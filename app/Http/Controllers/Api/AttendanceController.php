<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\SystemHtmlMail;
use App\Models\Attendance;
use App\Models\Member;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;

class AttendanceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $logs = Attendance::with(['member', 'recorder'])
            ->when($request->filled('date'), fn ($query) => $query->whereDate('attendance_date', $request->string('date')))
            ->latest('time_in')
            ->paginate(20);

        return response()->json([
            'data' => $logs->items(),
            'meta' => ['current_page' => $logs->currentPage(), 'last_page' => $logs->lastPage(), 'total' => $logs->total()],
        ]);
    }

    public function today(): JsonResponse
    {
        $today = now()->toDateString();

        return response()->json([
            'logs' => Attendance::with('member')->whereDate('attendance_date', $today)->latest('time_in')->get(),
            'count' => Attendance::whereDate('attendance_date', $today)->count(),
            'inactive_30_days' => Member::whereDoesntHave('attendanceRecords', fn ($q) => $q->whereDate('attendance_date', '>=', now()->subDays(30)->toDateString()))->count(),
        ]);
    }

    public function manual(Request $request): JsonResponse
    {
        $data = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
            'notes' => ['nullable', 'string'],
        ]);

        $member = Member::findOrFail($data['member_id']);
        $attendance = Attendance::updateOrCreate(
            ['member_id' => $member->id, 'attendance_date' => now()->toDateString()],
            [
                'recorded_by' => $request->user()->id,
                'time_in' => now(),
                'check_in_method' => 'manual',
                'status' => 'present',
                'notes' => $data['notes'] ?? null,
            ]
        );

        ActivityLogger::log($request->user()->id, 'attendance_recorded', 'Recorded attendance manually.', $member, $data, $request);

        return response()->json($attendance->load('member'));
    }

    public function scan(Request $request): JsonResponse
    {
        $data = $request->validate([
            'qr_code_token' => ['required', 'string'],
        ]);

        $member = Member::where('qr_code_token', $data['qr_code_token'])->firstOrFail();
        $attendance = Attendance::updateOrCreate(
            ['member_id' => $member->id, 'attendance_date' => now()->toDateString()],
            [
                'recorded_by' => $request->user()->id,
                'time_in' => now(),
                'check_in_method' => 'qr',
                'status' => 'present',
            ]
        );

        if ($member->email) {
            Mail::to($member->email)->send(new SystemHtmlMail(
                'Check-in Confirmed',
                'Your gym attendance has been recorded',
                'See you inside. Have a great workout.',
                ['Time In' => now()->format('M d, Y h:i A')]
            ));
        }

        ActivityLogger::log($request->user()->id, 'attendance_scanned', 'Recorded attendance via QR.', $member, [], $request);

        return response()->json($attendance->load('member'));
    }
}
