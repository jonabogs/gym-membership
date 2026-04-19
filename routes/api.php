<?php

use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\ExportController;
use App\Http\Controllers\Api\MemberController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PaymentController;
use App\Http\Controllers\Api\PlanController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SettingsController;
use App\Http\Controllers\Api\TrainerController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware('web')->group(function (): void {
    Route::get('/csrf-cookie', fn () => response()->json(['ok' => true]));

    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
    Route::post('/reset-password', [AuthController::class, 'resetPassword']);

    Route::middleware('auth')->group(function (): void {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/profile', [AuthController::class, 'updateProfile']);
    Route::put('/change-password', [AuthController::class, 'changePassword']);

    Route::get('/dashboard', [DashboardController::class, 'index']);
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::get('/plan-options', [PlanController::class, 'options']);

    Route::apiResource('users', UserController::class)->middleware('permission:manage_users');
    Route::apiResource('plans', PlanController::class)->middleware('permission:manage_plans');
    Route::apiResource('trainers', TrainerController::class)->middleware('permission:manage_trainers');

    Route::get('/members/export', [ExportController::class, 'members'])->middleware('permission:view_reports');
    Route::get('/payments/export', [ExportController::class, 'payments'])->middleware('permission:view_reports');
    Route::apiResource('members', MemberController::class)
        ->middlewareFor(['index', 'show'], 'permission:view_members')
        ->middlewareFor(['store', 'update', 'destroy'], 'permission:manage_members');
    Route::post('/members/{member}/renew', [MemberController::class, 'renew'])->middleware('permission:manage_members');
    Route::get('/members/{member}/qr', [MemberController::class, 'qr'])->middleware('permission:view_members');

    Route::get('/payments/summary', [PaymentController::class, 'summary'])->middleware('permission:view_payments');
    Route::get('/payments/{payment}/receipt', [PaymentController::class, 'receipt'])->middleware('permission:view_payments');
    Route::apiResource('payments', PaymentController::class)
        ->middlewareFor(['index', 'show'], 'permission:view_payments')
        ->middlewareFor(['store', 'update', 'destroy'], 'permission:manage_payments');

    Route::get('/attendance/today', [AttendanceController::class, 'today'])->middleware('permission:view_attendance');
    Route::get('/attendance', [AttendanceController::class, 'index'])->middleware('permission:view_attendance');
    Route::post('/attendance/manual', [AttendanceController::class, 'manual'])->middleware('permission:manage_attendance');
    Route::post('/attendance/scan', [AttendanceController::class, 'scan'])->middleware('permission:manage_attendance');

    Route::get('/reports', [ReportController::class, 'index'])->middleware('permission:view_reports');
    Route::get('/reports/pdf/{type}', [ReportController::class, 'pdf'])->middleware('permission:view_reports');
    Route::get('/reports/queries/advanced', [ReportController::class, 'advanced'])->middleware('permission:view_reports');

    Route::get('/settings', [SettingsController::class, 'show'])->middleware('permission:manage_settings');
    Route::put('/settings', [SettingsController::class, 'update'])->middleware('permission:manage_settings');
    Route::post('/settings/backup', [SettingsController::class, 'backup'])->middleware('permission:manage_settings');
    });
});
