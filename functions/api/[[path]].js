export async function onRequest({ request, env }) {
  try {
    return await env.BACKEND.fetch(request);
  } catch (error) {
    console.error("ScholarGPT backend request failed", error instanceof Error ? error.name : "UnknownError");
    return Response.json({ error: "The AI service is unavailable. Please try again later." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
