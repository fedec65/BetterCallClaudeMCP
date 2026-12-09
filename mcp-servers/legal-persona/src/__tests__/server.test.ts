import { describe, it, expect } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createLegalPersonaServer } from '../server.js';

async function callTool(name: string, args: Record<string, unknown>) {
  const server = createLegalPersonaServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'legal-persona-test', version: '0.0.1' });
  await Promise.all([client.connect(clientTransport), server.connect(serverTransport)]);
  try {
    return await client.callTool({ name, arguments: args });
  } finally {
    await client.close();
    await server.close();
  }
}

describe('legal-persona MCP responses', () => {
  it('returns legal_analyze output instead of serializing a Promise', async () => {
    const result = await callTool('legal_analyze', {
      document: 'Contratto di servizio tra Alfa SA e Beta Sagl.',
      analysis_depth: 'quick',
      language: 'it',
    });

    expect(result.isError).not.toBe(true);
    const content = (result.content as Array<{ type: 'text'; text: string }>)[0];
    expect(content.type).toBe('text');
    const output = JSON.parse(content.text);
    expect(output.summary.documentType).toBe('Contratto di servizio');
    expect(output.metadata.language).toBe('it');
  });

  it('returns legal_draft output instead of serializing a Promise', async () => {
    const result = await callTool('legal_draft', {
      document_type: 'service_agreement',
      context: 'Servizi di consulenza informatica.',
      parties: [{ name: 'Alfa SA', role: 'Cliente' }],
      language: 'it',
    });

    expect(result.isError).not.toBe(true);
    const content = (result.content as Array<{ type: 'text'; text: string }>)[0];
    expect(content.type).toBe('text');
    const output = JSON.parse(content.text);
    expect(output.metadata.language).toBe('it');
    expect(output.sections.length).toBeGreaterThan(0);
  });
});
