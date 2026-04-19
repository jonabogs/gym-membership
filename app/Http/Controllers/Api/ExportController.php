<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Member;
use App\Models\Payment;
use Illuminate\Http\Response;

class ExportController extends Controller
{
    public function members(): Response
    {
        $rows = Member::with('plan')->get()->map(fn ($member) => [
            $member->member_id,
            $member->full_name,
            $member->email,
            $member->contact_number,
            $member->status,
            $member->plan?->name,
            optional($member->expiration_date)->format('Y-m-d'),
        ]);

        return $this->csvResponse('members-export.csv', ['Member ID', 'Full Name', 'Email', 'Contact', 'Status', 'Plan', 'Expiration'], $rows);
    }

    public function payments(): Response
    {
        $rows = Payment::with(['member', 'plan'])->get()->map(fn ($payment) => [
            $payment->payment_id,
            $payment->receipt_number,
            $payment->member?->full_name,
            $payment->plan?->name,
            $payment->amount,
            $payment->method,
            $payment->payment_date->format('Y-m-d'),
        ]);

        return $this->csvResponse('payments-export.csv', ['Payment ID', 'Receipt', 'Member', 'Plan', 'Amount', 'Method', 'Date'], $rows);
    }

    protected function csvResponse(string $filename, array $headers, $rows): Response
    {
        $callback = function () use ($headers, $rows): void {
            $stream = fopen('php://output', 'w');
            fputcsv($stream, $headers);
            foreach ($rows as $row) {
                fputcsv($stream, $row);
            }
            fclose($stream);
        };

        return response()->streamDownload($callback, $filename, ['Content-Type' => 'text/csv']);
    }
}
