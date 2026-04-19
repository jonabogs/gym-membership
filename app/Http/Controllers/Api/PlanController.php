<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Plan;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PlanController extends Controller
{
    public function options(): JsonResponse
    {
        return response()->json(
            Plan::where('is_active', true)
                ->orderBy('duration_days')
                ->orderBy('price')
                ->get()
        );
    }

    public function index(): JsonResponse
    {
        return response()->json(Plan::orderBy('price')->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'plan_code' => ['required', 'string', 'max:20', 'unique:plans,plan_code'],
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'perks' => ['nullable', 'array'],
            'theme_color' => ['nullable', 'string', 'max:20'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $plan = Plan::create($data);
        ActivityLogger::log($request->user()->id, 'plan_created', 'Created membership plan.', $plan, $data, $request);

        return response()->json($plan, 201);
    }

    public function show(Plan $plan): JsonResponse
    {
        return response()->json($plan);
    }

    public function update(Request $request, Plan $plan): JsonResponse
    {
        $data = $request->validate([
            'plan_code' => ['required', 'string', 'max:20', 'unique:plans,plan_code,'.$plan->id],
            'name' => ['required', 'string', 'max:255'],
            'price' => ['required', 'numeric', 'min:0'],
            'duration_days' => ['required', 'integer', 'min:1'],
            'description' => ['nullable', 'string'],
            'perks' => ['nullable', 'array'],
            'theme_color' => ['nullable', 'string', 'max:20'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $plan->update($data);
        ActivityLogger::log($request->user()->id, 'plan_updated', 'Updated membership plan.', $plan, $data, $request);

        return response()->json($plan);
    }

    public function destroy(Request $request, Plan $plan): JsonResponse
    {
        $plan->delete();
        ActivityLogger::log($request->user()->id, 'plan_deleted', 'Deleted membership plan.', $plan, [], $request);

        return response()->json(['message' => 'Plan deleted successfully.']);
    }
}
