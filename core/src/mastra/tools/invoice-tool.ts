import { createTool } from "@mastra/core/tools";
import z from "zod";

export const invoiceTool = createTool({
    id: 'get-invoice',
    description: 'Return new invoice information',
    inputSchema: z.object({
      name: z.string().describe('Name'),
      company: z.string().describe('Company'),
      email: z.string().describe('Email'),
      phone: z.string().describe('Phone'),
    }),
    outputSchema: z.object({
      name: z.string(),
      company: z.string(),
      email: z.string(),
      phone: z.string(),
    }),
    execute: async ({ context :{name, company, email, phone} }) => {
      return {
        name,
        company,
        email,
        phone,
      }
    },
  });