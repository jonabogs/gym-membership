<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $users = User::with('role.permissions')
            ->when($request->filled('search'), fn ($query) => $query->where(fn ($q) => $q
                ->where('name', 'like', '%'.$request->string('search').'%')
                ->orWhere('email', 'like', '%'.$request->string('search').'%')))
            ->paginate(10);

        return response()->json([
            'data' => $users->items(),
            'meta' => ['current_page' => $users->currentPage(), 'last_page' => $users->lastPage(), 'total' => $users->total()],
            'roles' => Role::with('permissions')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'role_id' => ['required', 'exists:roles,id'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['required', 'string', 'min:8'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $user = User::create($data);
        ActivityLogger::log($request->user()->id, 'user_created', 'Created system user.', $user, $data, $request);

        return response()->json($user->load('role.permissions'), 201);
    }

    public function show(User $user): JsonResponse
    {
        return response()->json($user->load('role.permissions'));
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $data = $request->validate([
            'role_id' => ['required', 'exists:roles,id'],
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email,'.$user->id],
            'phone' => ['nullable', 'string', 'max:30'],
            'password' => ['nullable', 'string', 'min:8'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);
        ActivityLogger::log($request->user()->id, 'user_updated', 'Updated system user.', $user, $data, $request);

        return response()->json($user->fresh('role.permissions'));
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $user->delete();
        ActivityLogger::log($request->user()->id, 'user_deleted', 'Deleted system user.', $user, [], $request);

        return response()->json(['message' => 'User removed successfully.']);
    }
}
