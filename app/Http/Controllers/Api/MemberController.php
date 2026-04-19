<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\SystemHtmlMail;
use App\Models\Member;
use App\Models\MembershipRenewal;
use App\Models\Plan;
use App\Support\ActivityLogger;
use Illuminate\Support\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Mail;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class MemberController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $members = Member::with(['plan', 'trainer'])
            ->when($request->filled('search'), fn ($query) => $query->where(fn ($q) => $q
                ->where('full_name', 'like', '%'.$request->string('search').'%')
                ->orWhere('member_id', 'like', '%'.$request->string('search').'%')
                ->orWhere('email', 'like', '%'.$request->string('search').'%')))
            ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')))
            ->latest()
            ->paginate(10);

        return response()->json([
            'data' => collect($members->items())->map(fn (Member $member) => $this->serializeMember($member))->values(),
            'meta' => ['current_page' => $members->currentPage(), 'last_page' => $members->lastPage(), 'total' => $members->total()],
            'plans' => Plan::where('is_active', true)->orderBy('name')->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatedData($request);
        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('members', 'public');
        }

        $plan = Plan::find($data['plan_id']);
        $data['expiration_date'] = $data['expiration_date'] ?? Carbon::parse($data['start_date'])->addDays($plan?->duration_days ?? 30)->toDateString();
        $member = Member::create($data);
        ActivityLogger::log($request->user()->id, 'member_created', 'Created member profile.', $member, $data, $request);

        if ($member->email) {
            Mail::to($member->email)->send(new SystemHtmlMail(
                'Welcome to the Gym',
                'Welcome aboard, '.$member->full_name,
                'Your membership has been created successfully.',
                [
                    'Member ID' => $member->member_id,
                    'Plan' => $plan?->name ?? 'N/A',
                    'Expires' => optional(Carbon::parse($member->expiration_date))->format('M d, Y'),
                ]
            ));
        }

        return response()->json($this->serializeMember($member->load(['plan', 'trainer'])), 201);
    }

    public function show(Member $member): JsonResponse
    {
        return response()->json($this->serializeMember($member->load(['plan', 'trainer', 'payments', 'attendanceRecords' => fn ($q) => $q->latest()->limit(20)])));
    }

    public function update(Request $request, Member $member): JsonResponse
    {
        $data = $this->validatedData($request);
        if ($request->hasFile('photo')) {
            $data['photo_path'] = $request->file('photo')->store('members', 'public');
        }

        $member->update($data);
        ActivityLogger::log($request->user()->id, 'member_updated', 'Updated member profile.', $member, $data, $request);

        return response()->json($this->serializeMember($member->fresh(['plan', 'trainer'])));
    }

    public function destroy(Request $request, Member $member): JsonResponse
    {
        $member->delete();
        ActivityLogger::log($request->user()->id, 'member_deleted', 'Deleted member profile.', $member, [], $request);

        return response()->json(['message' => 'Member deleted successfully.']);
    }

    public function renew(Request $request, Member $member): JsonResponse
    {
        $data = $request->validate([
            'plan_id' => ['required', 'exists:plans,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        $plan = Plan::findOrFail($data['plan_id']);
        $previousExpiration = $member->expiration_date;
        $baseDate = $member->expiration_date && $member->expiration_date->isFuture() ? $member->expiration_date : now();
        $newExpiration = Carbon::parse($baseDate)
            ->addDays($plan->duration_days)
            ->toDateString();

        $member->update([
            'plan_id' => $plan->id,
            'status' => 'active',
            'expiration_date' => $newExpiration,
        ]);

        MembershipRenewal::create([
            'member_id' => $member->id,
            'plan_id' => $plan->id,
            'renewed_by' => $request->user()->id,
            'previous_expiration_date' => $previousExpiration,
            'new_expiration_date' => $newExpiration,
            'amount' => $data['amount'],
            'notes' => $data['notes'] ?? null,
        ]);

        if ($member->email) {
            Mail::to($member->email)->send(new SystemHtmlMail(
                'Membership Renewed',
                'Your membership has been renewed',
                'Your gym access remains active and updated.',
                [
                    'Plan' => $plan->name,
                    'New Expiration' => Carbon::parse($newExpiration)->format('M d, Y'),
                    'Amount' => number_format($data['amount'], 2),
                ]
            ));
        }

        ActivityLogger::log($request->user()->id, 'member_renewed', 'Renewed member membership.', $member, $data, $request);

        return response()->json($this->serializeMember($member->fresh(['plan', 'trainer'])));
    }

    public function qr(Member $member)
    {
        $svg = QrCode::size(260)->generate($member->qr_code_token);

        return response($svg, 200, ['Content-Type' => 'image/svg+xml']);
    }

    protected function validatedData(Request $request): array
    {
        return $request->validate([
            'full_name' => ['required', 'string', 'max:255'],
            'gender' => ['nullable', 'string', 'max:30'],
            'age' => ['nullable', 'integer', 'min:1', 'max:120'],
            'contact_number' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'address' => ['nullable', 'string'],
            'emergency_contact' => ['nullable', 'string', 'max:255'],
            'plan_id' => ['required', 'exists:plans,id'],
            'trainer_id' => ['nullable', 'exists:trainers,id'],
            'start_date' => ['required', 'date'],
            'expiration_date' => ['nullable', 'date'],
            'status' => ['required', 'string', 'max:50'],
            'notes' => ['nullable', 'string'],
            'photo' => ['nullable', 'image', 'max:2048'],
        ]);
    }

    protected function serializeMember(Member $member): array
    {
        $data = $member->toArray();
        $data['photo_url'] = $member->photo_path ? Storage::disk('public')->url($member->photo_path) : null;

        return $data;
    }
}
