<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\ReportLog;
use App\Models\Setting;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json([
            'settings' => Setting::orderBy('key')->get(),
            'activity_logs' => ActivityLog::with('user')->latest()->limit(20)->get(),
            'report_logs' => ReportLog::with('user')->latest()->limit(20)->get(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'settings' => ['required', 'array'],
        ]);

        foreach ($data['settings'] as $setting) {
            Setting::updateOrCreate(['key' => $setting['key']], ['value' => $setting['value'] ?? null, 'type' => $setting['type'] ?? 'string']);
        }

        ActivityLogger::log($request->user()->id, 'settings_updated', 'Updated system settings.', null, $data, $request);

        return response()->json(['message' => 'Settings updated successfully.']);
    }

    public function backup(Request $request): JsonResponse
    {
        $database = database_path('database.sqlite');
        $target = storage_path('app/backups/gym-membership-'.now()->format('Ymd-His').'.sqlite');

        if (file_exists($database)) {
            if (! is_dir(dirname($target))) {
                mkdir(dirname($target), 0777, true);
            }

            copy($database, $target);
        }

        ActivityLogger::log($request->user()->id, 'backup_created', 'Created database backup.', null, ['file' => basename($target)], $request);

        return response()->json(['message' => 'Backup created successfully.', 'file' => basename($target)]);
    }
}
