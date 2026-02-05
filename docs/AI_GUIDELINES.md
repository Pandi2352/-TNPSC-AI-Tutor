# AI Integration Guidelines (Gemini 2.5 Flash)

## 📌 Core Principles
1.  **RAG-Only (Grounded):** Gemini must only answer based on the provided syllabus notes. If a topic is not in the context, it should state that it is outside the TNPSC syllabus.
2.  **Bilingual Support:** Responses should support Tamil, English, and "Tanglish" (Mixed) as per user preference.
3.  **Strict Formatting:** Use JSON mode for all backend communication to ensure stable parsing of AI-generated MCQs or explanations.
4.  **No Hallucinations:** Use a low temperature setting (~0.2) to prioritize accuracy over creativity.

## 🛠️ Implementation Strategy

### RAG Workflow
1.  **Query:** User asks "Explain photosynthesis in Tamil".
2.  **Context Fetch:** Backend retrieves the "Photosynthesis" note from MongoDB.
3.  **Prompt Construction:** 
    ```text
    System: You are a TNPSC Expert Tutor. Answer ONLY using the context provided below.
    Context: [Notes Content]
    User: Explain photosynthesis in Tamil.
    ```
4.  **Generation:** Gemini returns the explanation grounded in the provided notes.

### Safety Guardrails
- **Syllabus Filter:** A pre-prompt check to ensure the user isn't asking off-topic questions (e.g., cooking recipes).
- **Tone Check:** Maintain an encouraging, educational tone suitable for a civil service aspirant.
- **Answer Validation:** For AI-generated MCQs, the system must cross-check the answer against the source text before presenting it to the user.

## 📈 Optimization
- **Caching:** Cache common AI explanations to reduce API costs.
- **Batching:** Use batch processing for calculating "Trending Topic" insights from thousands of user events.
