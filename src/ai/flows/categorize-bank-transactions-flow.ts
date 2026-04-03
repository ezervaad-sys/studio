'use server';
/**
 * @fileOverview A Genkit flow for automatically suggesting categories for bank transaction descriptions.
 *
 * - categorizeBankTransaction - A function that handles the bank transaction categorization process.
 * - CategorizeBankTransactionInput - The input type for the categorizeBankTransaction function.
 * - CategorizeBankTransactionOutput - The return type for the categorizeBankTransaction function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const CategorizeBankTransactionInputSchema = z.object({
  transactionDescription: z
    .string()
    .describe('The description of the bank transaction to categorize.'),
});
export type CategorizeBankTransactionInput = z.infer<
  typeof CategorizeBankTransactionInputSchema
>;

const CategorizeBankTransactionOutputSchema = z.object({
  category: z
    .enum([
      'Gardening Aid Income',
      'Cleaning Aid Income',
      'Municipal Tax Income',
      'Council Budget Income',
      'Variable Expense',
      'Other Income',
      'Other Expense',
      'Uncategorized',
    ])
    .describe(
      'The suggested category for the bank transaction, chosen from a predefined list.'
    ),
});
export type CategorizeBankTransactionOutput = z.infer<
  typeof CategorizeBankTransactionOutputSchema
>;

export async function categorizeBankTransaction(
  input: CategorizeBankTransactionInput
): Promise<CategorizeBankTransactionOutput> {
  return categorizeBankTransactionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'categorizeBankTransactionPrompt',
  input: { schema: CategorizeBankTransactionInputSchema },
  output: { schema: CategorizeBankTransactionOutputSchema },
  prompt: `You are an AI assistant for a community budget management system. Your task is to categorize bank transaction descriptions.

Based on the provided transaction description, select the most appropriate category from the following list:
- 'Gardening Aid Income' (הכנסה עבור עזרה בגינון)
- 'Cleaning Aid Income' (הכנסה עבור עזרה בניקיון)
- 'Municipal Tax Income' (הכנסה ממס מוניציפלי)
- 'Council Budget Income' (הכנסה מתקציב מועצה)
- 'Variable Expense' (הוצאה משתנה)
- 'Other Income' (הכנסה אחרת)
- 'Other Expense' (הוצאה אחרת)
- 'Uncategorized' (לא מקוטלג)

If the description clearly indicates an expense that doesn't fit 'Variable Expense', use 'Other Expense'. If it indicates income not matching a specific income type, use 'Other Income'. If you cannot determine a suitable category, use 'Uncategorized'.

Transaction Description: {{{transactionDescription}}}`,
});

const categorizeBankTransactionFlow = ai.defineFlow(
  {
    name: 'categorizeBankTransactionFlow',
    inputSchema: CategorizeBankTransactionInputSchema,
    outputSchema: CategorizeBankTransactionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
