<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <style>
        body { font-family: DejaVu Sans, sans-serif; color: #111827; }
        .card { border: 1px solid #d1d5db; border-radius: 14px; padding: 24px; }
        .title { font-size: 24px; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; }
        td { padding: 10px 0; border-bottom: 1px solid #e5e7eb; }
    </style>
</head>
<body>
    <div class="card">
        <div class="title">Gym Membership Payment Receipt</div>
        <table>
            <tr><td>Receipt Number</td><td>{{ $payment->receipt_number }}</td></tr>
            <tr><td>Payment ID</td><td>{{ $payment->payment_id }}</td></tr>
            <tr><td>Member</td><td>{{ $payment->member?->full_name }}</td></tr>
            <tr><td>Plan</td><td>{{ $payment->plan?->name }}</td></tr>
            <tr><td>Amount</td><td>{{ number_format((float) $payment->amount, 2) }}</td></tr>
            <tr><td>Method</td><td>{{ $payment->method }}</td></tr>
            <tr><td>Date</td><td>{{ $payment->payment_date->format('M d, Y') }}</td></tr>
            <tr><td>Recorded By</td><td>{{ $payment->user?->name }}</td></tr>
        </table>
    </div>
</body>
</html>
