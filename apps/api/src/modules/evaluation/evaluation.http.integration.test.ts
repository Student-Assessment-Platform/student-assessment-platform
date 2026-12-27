import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EvaluationModule } from './evaluation.module.js';
import {
  AUTH_TOKEN_VERIFIER,
  type AuthenticatedActor,
  type AuthTokenVerifierPort,
} from './evaluation.types.js';

const TOKEN_ACTORS = new Map<string, AuthenticatedActor>([
  ['tok-teacher-1', { sub: 'teacher-1', roles: ['TEACHER'], displayName: 'Teacher One' }],
  ['tok-teacher-2', { sub: 'teacher-2', roles: ['TEACHER'], displayName: 'Teacher Two' }],
  ['tok-admin', { sub: 'admin-1', roles: ['ADMIN'], displayName: 'Admin User' }],
  ['tok-student', { sub: 'student-101', roles: ['STUDENT'], displayName: 'Student User' }],
]);

class StubTokenVerifier implements AuthTokenVerifierPort {
  async verifyBearerToken(token: string): Promise<AuthenticatedActor> {
    const actor = TOKEN_ACTORS.get(token);
    if (!actor) throw new UnauthorizedException('Invalid or expired access token.');
    return actor;
  }
}

describe('EvaluationController (HTTP integration)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [EvaluationModule],
    })
      .overrideProvider(AUTH_TOKEN_VERIFIER)
      .useClass(StubTokenVerifier)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 when bearer token is missing or invalid', async () => {
    const missing = await request(app.getHttpServer()).get('/api/v1/evaluations/dashboard');
    expect(missing.status).toBe(401);
    expect(missing.body).toMatchObject({
      statusCode: 401,
      error: 'Unauthorized',
      path: '/api/v1/evaluations/dashboard',
    });

    const invalid = await request(app.getHttpServer())
      .get('/api/v1/evaluations/dashboard')
      .set('Authorization', 'Bearer bad-token');
    expect(invalid.status).toBe(401);
  });

  it('returns 403 when a STUDENT tries to access any evaluation route', async () => {
    const dash = await request(app.getHttpServer())
      .get('/api/v1/evaluations/dashboard')
      .set('Authorization', 'Bearer tok-student');
    expect(dash.status).toBe(403);

    const queue = await request(app.getHttpServer())
      .get('/api/v1/evaluations/submissions')
      .set('Authorization', 'Bearer tok-student');
    expect(queue.status).toBe(403);

    const auto = await request(app.getHttpServer())
      .post('/api/v1/evaluations/attempts/att-1001/auto-evaluate')
      .set('Authorization', 'Bearer tok-student');
    expect(auto.status).toBe(403);
  });

  it('enforces cross-teacher 403, rejects mass assignment, validates marks, and locks finalized evaluations', async () => {
    // Teacher 2 cannot auto-evaluate Teacher 1's attempt
    const crossTeacher = await request(app.getHttpServer())
      .post('/api/v1/evaluations/attempts/att-1001/auto-evaluate')
      .set('Authorization', 'Bearer tok-teacher-2');
    expect(crossTeacher.status).toBe(403);

    // Teacher 1 auto-evaluates att-1001
    const autoRes = await request(app.getHttpServer())
      .post('/api/v1/evaluations/attempts/att-1001/auto-evaluate')
      .set('Authorization', 'Bearer tok-teacher-1');
    expect(autoRes.status).toBe(200);
    expect(autoRes.body.autoScore).toBe(8);
    const evaluationId = autoRes.body.id as string;

    // Reject client-supplied totalScore / status mass assignment
    const massAssign = await request(app.getHttpServer())
      .put(`/api/v1/evaluations/${evaluationId}/questions/q-os-4/grade`)
      .set('Authorization', 'Bearer tok-teacher-1')
      .send({ awardedMarks: 5, remarks: 'Attempt hijack', totalScore: 100, status: 'FINALIZED' });
    expect(massAssign.status).toBe(400);
    expect(massAssign.body.error).toBe('Bad Request');

    // Reject marks exceeding question maxMarks (7)
    const tooHigh = await request(app.getHttpServer())
      .put(`/api/v1/evaluations/${evaluationId}/questions/q-os-4/grade`)
      .set('Authorization', 'Bearer tok-teacher-1')
      .send({ awardedMarks: 9, remarks: 'Too high' });
    expect(tooHigh.status).toBe(400);

    // Grade subjective question validly
    const graded = await request(app.getHttpServer())
      .put(`/api/v1/evaluations/${evaluationId}/questions/q-os-4/grade`)
      .set('Authorization', 'Bearer tok-teacher-1')
      .send({ awardedMarks: 6, remarks: 'Solid explanation' });
    expect(graded.status).toBe(200);
    expect(graded.body.totalScore).toBe(14);
    expect(graded.body.status).toBe('READY_TO_FINALIZE');

    // Team I finalized endpoint rejects unfinalized record
    const prematureResults = await request(app.getHttpServer())
      .get(`/api/v1/evaluations/${evaluationId}/finalized`)
      .set('Authorization', 'Bearer tok-admin');
    expect(prematureResults.status).toBe(409);

    // Finalize evaluation
    const finalized = await request(app.getHttpServer())
      .post(`/api/v1/evaluations/${evaluationId}/finalize`)
      .set('Authorization', 'Bearer tok-teacher-1')
      .send({ overallFeedback: 'Well done.' });
    expect(finalized.status).toBe(200);
    expect(finalized.body.status).toBe('FINALIZED');
    expect(finalized.body.totalScore).toBe(14);
    expect(finalized.body.passed).toBe(true);

    // Admin can retrieve finalized authoritative DTO
    const adminRead = await request(app.getHttpServer())
      .get(`/api/v1/evaluations/${evaluationId}/finalized`)
      .set('Authorization', 'Bearer tok-admin');
    expect(adminRead.status).toBe(200);
    expect(adminRead.body.evaluationId).toBe(evaluationId);

    // Subsequent edit is blocked with 409 Conflict
    const lockedEdit = await request(app.getHttpServer())
      .put(`/api/v1/evaluations/${evaluationId}/questions/q-os-4/grade`)
      .set('Authorization', 'Bearer tok-teacher-1')
      .send({ awardedMarks: 7, remarks: 'Too late' });
    expect(lockedEdit.status).toBe(409);
  });

  it('returns 404 for unknown evaluation IDs', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/v1/evaluations/eval-does-not-exist')
      .set('Authorization', 'Bearer tok-admin');
    expect(res.status).toBe(404);
  });
});
