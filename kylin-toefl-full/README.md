This is the full Kylin TOEFL project. Run backend and frontend separately as described in README.md

## OpenAI Integration
To enable real AI features, set your OpenAI API key in backend/.env as:

```
OPENAI_API_KEY=sk-xxxx
```

Endpoints that will call OpenAI when the key is present: /api/vocab/lookup, /api/reading/analyze, /api/listening/analyze, /api/writing/feedback, /api/speaking/feedback.
Refer to OpenAI docs: https://platform.openai.com/docs for model choices and quotas.
