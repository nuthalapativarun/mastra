import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import type { ModelInformation } from '../types';
import { OpenAIReasoningSchemaCompatLayer } from './openai-reasoning';
import { createSuite } from './test-suite';

describe('OpenAIReasoningSchemaCompatLayer', () => {
  const modelInfo: ModelInformation = {
    provider: 'openai',
    modelId: 'o1',
    supportsStructuredOutputs: false,
  };

  const compat = new OpenAIReasoningSchemaCompatLayer(modelInfo);
  createSuite(compat);

  describe('shouldApply', () => {
    it('should apply for OpenAI models without structured outputs', () => {
      const modelInfo: ModelInformation = {
        provider: 'openai',
        modelId: 'o4',
        supportsStructuredOutputs: false,
      };

      const layer = new OpenAIReasoningSchemaCompatLayer(modelInfo);
      expect(layer.shouldApply()).toBe(true);
    });

    it('should apply for OpenAI models with structured outputs', () => {
      const modelInfo: ModelInformation = {
        provider: 'openai',
        modelId: 'o4',
        supportsStructuredOutputs: true,
      };

      const layer = new OpenAIReasoningSchemaCompatLayer(modelInfo);
      expect(layer.shouldApply()).toBe(true);
    });

    it('should not apply for non-OpenAI models', () => {
      const modelInfo: ModelInformation = {
        provider: 'anthropic',
        modelId: 'claude-3-5-sonnet',
        supportsStructuredOutputs: false,
      };

      const layer = new OpenAIReasoningSchemaCompatLayer(modelInfo);
      expect(layer.shouldApply()).toBe(false);
    });
  });

  describe('defaultZodStringHandler — unrecognized string_format checks are preserved', () => {
    it('preserves datetime validation so non-datetime strings are rejected', () => {
      const schema = z.object({ ts: z.string().datetime() });
      const processed = compat.processToCompatSchema(schema);
      const result = processed['~standard'].validate({ ts: 'not-a-datetime' });
      expect('issues' in result).toBe(true);
    });

    it('preserves datetime validation so valid ISO datetimes are accepted', () => {
      const schema = z.object({ ts: z.string().datetime() });
      const processed = compat.processToCompatSchema(schema);
      const result = processed['~standard'].validate({ ts: '2024-01-01T00:00:00Z' });
      expect('issues' in result).toBe(false);
    });

    it('preserves date validation so non-date strings are rejected', () => {
      const schema = z.object({ d: z.string().date() });
      const processed = compat.processToCompatSchema(schema);
      const result = processed['~standard'].validate({ d: 'not-a-date' });
      expect('issues' in result).toBe(true);
    });

    it('preserves base64 validation so invalid base64 is rejected', () => {
      const schema = z.object({ b: z.string().base64() });
      const processed = compat.processToCompatSchema(schema);
      const result = processed['~standard'].validate({ b: '!!invalid!!' });
      expect('issues' in result).toBe(true);
    });

    it('preserves ulid validation so invalid ulid strings are rejected', () => {
      const schema = z.object({ id: z.string().ulid() });
      const processed = compat.processToCompatSchema(schema);
      const result = processed['~standard'].validate({ id: 'not-a-ulid' });
      expect('issues' in result).toBe(true);
    });
  });
});
