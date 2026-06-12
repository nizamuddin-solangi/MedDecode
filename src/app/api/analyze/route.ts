import { NextRequest, NextResponse } from 'next/server';
import { ai } from '@/lib/gemini';

export const maxDuration = 60; // Allow serverless route to run up to 60 seconds (useful for long PDFs)

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const language = formData.get('language') as string || 'ur';

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    const validMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'application/pdf'
    ];

    if (!validMimeTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload an image (JPEG, PNG, WEBP) or a PDF file.' },
        { status: 400 }
      );
    }

    // Convert file arrayBuffer to base64
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = buffer.toString('base64');

    const promptText = `
You are an expert, empathetic medical explainer and doctor. 
Your goal is to explain this medical report in extremely simple, plain language for an ordinary Pakistani family who has no medical background. 

Extract all parameters, findings, values, reference ranges, and abnormal indicators. Explain everything in a reassuring, clear, and easy-to-understand way.

Follow these rules:
1. Translate medical terms into simple analogies:
   - For example, describe "Hemoglobin" as "Hemoglobin (Khoon ka surkh hissa / blood's oxygen carrier)".
   - Explain "Platelets" as "Platelets (Khoon jamane wale cell / cells that stop bleeding)".
2. Status flags:
   - "Normal": inside normal range.
   - "High": above reference range.
   - "Low": below reference range.
   - "Urgent": requires immediate doctor checkup.
3. Keep explanation descriptions direct, brief, and actionable. Avoid complex medical jargon in the explanations.
4. Output must be in JSON matching the specified schema.
    `;

    // Define response schema for Gemini
    const responseSchema = {
      type: 'OBJECT',
      properties: {
        patient_name: { type: 'STRING', description: 'Patient name if visible, otherwise null' },
        report_type: { type: 'STRING', description: 'Type of report: e.g., Blood Test, MRI, X-Ray, etc.' },
        report_date: { type: 'STRING', description: 'Date of report if visible, otherwise null' },
        overall_summary_en: { type: 'STRING', description: 'Reassuring overall health summary in English' },
        overall_summary_ur: { type: 'STRING', description: 'Reassuring overall health summary in simple Urdu' },
        status_classification: { 
          type: 'STRING', 
          description: 'Must be one of: "Normal", "Requires Attention", "Urgent Doctor Visit Required"' 
        },
        items: {
          type: 'ARRAY',
          description: 'List of all medical parameters, values, and findings',
          items: {
            type: 'OBJECT',
            properties: {
              name: { type: 'STRING', description: 'Clinical name of the parameter/marker (e.g. Hemoglobin)' },
              measured_value: { type: 'STRING', description: 'Measured value (e.g. 10.2 g/dL)' },
              reference_range: { type: 'STRING', description: 'Normal reference range (e.g. 12.0 - 16.0 g/dL)' },
              status: { 
                type: 'STRING', 
                description: 'Must be one of: "Normal", "High", "Low", "Urgent"' 
              },
              explanation_en: { type: 'STRING', description: 'Simple English explanation of what this means' },
              explanation_ur: { type: 'STRING', description: 'Simple Urdu explanation of what this means' }
            },
            required: ['name', 'measured_value', 'reference_range', 'status', 'explanation_en', 'explanation_ur']
          }
        },
        doctor_questions_en: {
          type: 'ARRAY',
          description: '3 to 5 questions the patient should ask their doctor in English',
          items: { type: 'STRING' }
        },
        doctor_questions_ur: {
          type: 'ARRAY',
          description: '3 to 5 questions the patient should ask their doctor in Urdu',
          items: { type: 'STRING' }
        }
      },
      required: [
        'report_type',
        'overall_summary_en',
        'overall_summary_ur',
        'status_classification',
        'items',
        'doctor_questions_en',
        'doctor_questions_ur'
      ]
    };

    // Invoke Gemini 1.5 Flash Vision
    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: file.type
          }
        },
        promptText
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: responseSchema
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Empty response from Gemini API.');
    }

    const parsedJson = JSON.parse(resultText);

    return NextResponse.json(parsedJson);

  } catch (error: any) {
    console.error('Error parsing medical report:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to analyze the medical report. Please check the file and try again.' },
      { status: 500 }
    );
  }
}
