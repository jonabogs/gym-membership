<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Trainer;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TrainerController extends Controller
{
    public function index(): JsonResponse
    {
        return response()->json(Trainer::withCount('members')->latest()->get());
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedData($request);
        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('trainers', 'public');
        }

        $trainer = Trainer::create($data);
        ActivityLogger::log($request->user()->id, 'trainer_created', 'Created trainer profile.', $trainer, $data, $request);

        return response()->json($trainer, 201);
    }

    public function show(Trainer $trainer): JsonResponse
    {
        return response()->json($trainer->loadCount('members'));
    }

    public function update(Request $request, Trainer $trainer): JsonResponse
    {
        $data = $this->validatedData($request);
        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('trainers', 'public');
        }

        $trainer->update($data);
        ActivityLogger::log($request->user()->id, 'trainer_updated', 'Updated trainer profile.', $trainer, $data, $request);

        return response()->json($trainer);
    }

    public function destroy(Request $request, Trainer $trainer): JsonResponse
    {
        $trainer->delete();
        ActivityLogger::log($request->user()->id, 'trainer_deleted', 'Deleted trainer profile.', $trainer, [], $request);

        return response()->json(['message' => 'Trainer deleted successfully.']);
    }

    protected function validatedData(Request $request): array
    {
        return $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'contact_number' => ['nullable', 'string', 'max:30'],
            'specialty' => ['nullable', 'string', 'max:255'],
            'bio' => ['nullable', 'string'],
            'monthly_rate' => ['nullable', 'numeric', 'min:0'],
            'status' => ['required', 'string', 'max:50'],
            'hire_date' => ['nullable', 'date'],
            'photo' => ['nullable', 'image', 'max:2048'],
        ]);
    }
}
