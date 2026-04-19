<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\Member;
use App\Models\Payment;
use App\Models\Plan;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(): JsonResponse
    {
        $today = now()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();
        $monthExpression = DB::getDriverName() === 'sqlite'
            ? "strftime('%Y-%m', payment_date)"
            : "DATE_FORMAT(payment_date, '%Y-%m')";

        $cards = [
            'total_members' => Member::count(),
            'active_members' => Member::where('status', 'active')->count(),
            'expired_memberships' => Member::whereDate('expiration_date', '<', now())->count(),
            'todays_checkins' => Attendance::whereDate('attendance_date', $today)->count(),
            'monthly_revenue' => (float) Payment::whereDate('payment_date', '>=', $monthStart)->sum('amount'),
            'new_members_this_month' => Member::whereDate('created_at', '>=', $monthStart)->count(),
        ];

        $revenueTrend = Payment::query()
            ->selectRaw("{$monthExpression} as month, SUM(amount) as total")
            ->groupBy('month')
            ->orderBy('month')
            ->limit(12)
            ->get();

        $checkinTrend = Attendance::query()
            ->selectRaw('attendance_date as date, COUNT(*) as total')
            ->whereDate('attendance_date', '>=', now()->subDays(6)->toDateString())
            ->groupBy('attendance_date')
            ->orderBy('attendance_date')
            ->get();

        $planDistribution = Plan::query()
            ->leftJoin('members', 'members.plan_id', '=', 'plans.id')
            ->select('plans.name', DB::raw('COUNT(members.id) as total'))
            ->groupBy('plans.id', 'plans.name')
            ->orderByDesc('total')
            ->get();

        $expiringSoon = Member::query()
            ->with(['plan', 'trainer'])
            ->whereBetween('expiration_date', [now()->toDateString(), now()->addDays(7)->toDateString()])
            ->orderBy('expiration_date')
            ->limit(6)
            ->get();

        return response()->json(compact('cards', 'revenueTrend', 'checkinTrend', 'planDistribution', 'expiringSoon'));
    }
}
