"use client";

import { useState } from "react";
import { generatePlan } from "@/lib/api";

export default function Home() {
  const [tasks, setTasks] = useState("");
  const [plan, setPlan] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!tasks.trim()) return;
    setLoading(true);

    try {
      const result = await generatePlan(tasks);
      setPlan(result.plan);
    } catch (error) {
      console.error(error);
      alert("Failed to generate plan. Make sure the backend server is running.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white flex items-center justify-center p-6">
      <div className="w-full max-w-3xl rounded-2xl bg-gray-900 p-8 shadow-xl border border-gray-800">
        <h1 className="text-4xl font-bold mb-2 text-blue-400">DayFlow AI 🚀</h1>
        <p className="text-gray-400 mb-6">
          Enter your tasks below to generate an optimized daily schedule.
        </p>

        <textarea
          className="w-full h-40 rounded-lg bg-gray-800 p-4 text-white outline-none resize-none border border-gray-700 focus:border-blue-500 transition-all"
          placeholder="Example:&#10;Wake up at 7&#10;Gym&#10;College at 2 PM&#10;Study DSA&#10;Sleep before 11"
          value={tasks}
          onChange={(e) => setTasks(e.target.value)}
        />

        <button
          onClick={handleGenerate}
          disabled={loading}
          className="mt-4 w-full rounded-lg bg-blue-600 py-3 font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "Generating Schedule..." : "Generate Schedule"}
        </button>

        {plan && (
          <div className="mt-8 rounded-lg bg-gray-800 p-6 border border-gray-700">
            <h2 className="mb-3 text-xl font-semibold text-blue-300">
              Your Daily Plan
            </h2>
            <pre className="whitespace-pre-wrap text-gray-200 font-sans text-base leading-relaxed">
              {plan}
            </pre>
          </div>
        )}
      </div>
    </main>
  );
}
