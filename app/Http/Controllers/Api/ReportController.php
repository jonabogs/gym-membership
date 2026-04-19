<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Member;
use App\Models\Payment;
use App\Models\Plan;
use App\Models\ReportLog;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $paymentMonthExpression = DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', payment_date)"
            : "DATE_FORMAT(payment_date, '%Y-%m')";

        $reports = [
            'member_list' => Member::with('plan')->latest()->get(),
            'payment_reports' => Payment::with(['member', 'plan', 'user'])->latest('payment_date')->get(),
            'monthly_revenue' => Payment::query()->selectRaw("{$paymentMonthExpression} as month, SUM(amount) as total")->groupBy('month')->orderBy('month')->get(),
            'attendance_logs' => Attendance::with('member')->latest('attendance_date')->get(),
            'expired_members' => Member::with('plan')->whereDate('expiration_date', '<', now()->toDateString())->get(),
            'membership_summary' => Plan::query()->leftJoin('members', 'members.plan_id', '=', 'plans.id')->select('plans.name', DB::raw('COUNT(members.id) as members_count'), DB::raw('SUM(plans.price) as projected_revenue'))->groupBy('plans.id', 'plans.name')->get(),
        ];

        return response()->json($reports);
    }

    public function advanced(): JsonResponse
    {
        $paymentMonthExpression = DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', payment_date)"
            : "DATE_FORMAT(payment_date, '%Y-%m')";
        $memberMonthExpression = DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', created_at)"
            : "DATE_FORMAT(created_at, '%Y-%m')";

        return response()->json([
            'top_paying_members' => Payment::query()
                ->join('members', 'members.id', '=', 'payments.member_id')
                ->select('members.full_name', 'members.member_id', DB::raw('SUM(payments.amount) as total_paid'))
                ->groupBy('members.id', 'members.full_name', 'members.member_id')
                ->orderByDesc('total_paid')
                ->limit(5)
                ->get(),
            'monthly_revenue_trend' => Payment::query()
                ->selectRaw("{$paymentMonthExpression} as month, SUM(amount) as total")
                ->groupBy('month')
                ->orderBy('month')
                ->get(),
            'expired_memberships_this_week' => Member::whereBetween('expiration_date', [now()->startOfWeek()->toDateString(), now()->endOfWeek()->toDateString()])->get(['member_id', 'full_name', 'expiration_date']),
            'members_no_attendance_30_days' => Member::whereDoesntHave('attendanceRecords', fn ($q) => $q->whereDate('attendance_date', '>=', now()->subDays(30)->toDateString()))->get(['member_id', 'full_name', 'status']),
            'most_popular_membership_plan' => Plan::query()->leftJoin('members', 'members.plan_id', '=', 'plans.id')->select('plans.name', DB::raw('COUNT(members.id) as total_members'))->groupBy('plans.id', 'plans.name')->orderByDesc('total_members')->first(),
            'new_registrations_per_month' => Member::query()->selectRaw("{$memberMonthExpression} as month, COUNT(*) as total")->groupBy('month')->orderBy('month')->get(),
            'payment_totals_by_method' => Payment::query()->select('method', DB::raw('SUM(amount) as total'))->groupBy('method')->get(),
            'attendance_frequency_ranking' => Attendance::query()->join('members', 'members.id', '=', 'attendance.member_id')->select('members.full_name', 'members.member_id', DB::raw('COUNT(attendance.id) as visits'))->groupBy('members.id', 'members.full_name', 'members.member_id')->orderByDesc('visits')->limit(10)->get(),
        ]);
    }

    public function pdf(Request $request, string $type)
    {
        $payload = match ($type) {
            'members' => ['title' => 'Member List', 'rows' => Member::with('plan')->get()],
            'payments' => ['title' => 'Payment Report', 'rows' => Payment::with(['member', 'plan', 'user'])->get()],
            'attendance' => ['title' => 'Attendance Logs', 'rows' => Attendance::with('member')->get()],
            'expired' => ['title' => 'Expired Members', 'rows' => Member::with('plan')->whereDate('expiration_date', '<', now()->toDateString())->get()],
            default => ['title' => 'Membership Summary', 'rows' => Plan::withCount('members')->get()],
        };

        ReportLog::create([
            'user_id' => $request->user()->id,
            'report_type' => $type,
            'filters' => [],
            'file_name' => strtolower($payload['title']).'.pdf',
            'generated_at' => now(),
        ]);

        return Pdf::loadView('pdf.report', $payload)->download(strtolower(str_replace(' ', '-', $payload['title'])).'.pdf');
    }
}
