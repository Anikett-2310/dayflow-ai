const API_URL = "http://127.0.0.1:8000";

export async function generatePlan(tasks: string) {
  const response = await fetch(`${API_URL}/generate-plan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ tasks }),
  });

  if (!response.ok) {
    throw new Error("Failed to generate plan");
  }

  return response.json();
}
