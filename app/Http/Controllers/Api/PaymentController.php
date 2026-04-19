<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\SystemHtmlMail;
use App\Models\Payment;
use App\Support\ActivityLogger;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class PaymentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $payments = Payment::with(['member', 'plan', 'user'])
            ->when($request->filled('search'), fn ($query) => $query->where(fn ($q) => $q
                ->where('payment_id', 'like', '%'.$request->string('search').'%')
                ->orWhere('receipt_number', 'like', '%'.$request->string('search').'%')))
            ->latest('payment_date')
            ->paginate(10);

        return response()->json([
            'data' => $payments->items(),
            'meta' => ['current_page' => $payments->currentPage(), 'last_page' => $payments->lastPage(), 'total' => $payments->total()],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
            'plan_id' => ['nullable', 'exists:plans,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'payment_date' => ['required', 'date'],
            'method' => ['required', 'string', 'max:50'],
            'status' => ['required', 'string', 'max:50'],
            'notes' => ['nullable', 'string'],
        ]);

        $data['user_id'] = $request->user()->id;
        $payment = Payment::create($data);
        $payment->load(['member', 'plan', 'user']);

        if ($payment->member?->email) {
            try {
                Mail::to($payment->member->email)->send(new SystemHtmlMail(
                    'Payment Receipt',
                    'Your payment was received',
                    'Thank you for your payment. Your receipt details are below.',
                    [
                        'Receipt No.' => $payment->receipt_number,
                        'Member' => $payment->member->full_name,
                        'Amount' => number_format((float) $payment->amount, 2),
                        'Method' => $payment->method,
                        'Date' => $payment->payment_date->format('M d, Y'),
                    ]
                ));
            } catch (Throwable $exception) {
                Log::warning('Payment receipt email failed to send.', [
                    'payment_id' => $payment->id,
                    'member_email' => $payment->member->email,
                    'error' => $exception->getMessage(),
                ]);
            }
        }

        ActivityLogger::log($request->user()->id, 'payment_created', 'Recorded payment.', $payment, $data, $request);

        return response()->json($payment, 201);
    }

    public function show(Payment $payment): JsonResponse
    {
        return response()->json($payment->load(['member', 'plan', 'user']));
    }

    public function update(Request $request, Payment $payment): JsonResponse
    {
        $data = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
            'plan_id' => ['nullable', 'exists:plans,id'],
            'amount' => ['required', 'numeric', 'min:0'],
            'payment_date' => ['required', 'date'],
            'method' => ['required', 'string', 'max:50'],
            'status' => ['required', 'string', 'max:50'],
            'notes' => ['nullable', 'string'],
        ]);

        $payment->update($data);
        ActivityLogger::log($request->user()->id, 'payment_updated', 'Updated payment.', $payment, $data, $request);

        return response()->json($payment->fresh(['member', 'plan', 'user']));
    }

    public function destroy(Request $request, Payment $payment): JsonResponse
    {
        $payment->delete();
        ActivityLogger::log($request->user()->id, 'payment_deleted', 'Deleted payment.', $payment, [], $request);

        return response()->json(['message' => 'Payment deleted successfully.']);
    }

    public function summary(): JsonResponse
    {
        return response()->json([
            'revenue_total' => (float) Payment::sum('amount'),
            'monthly_total' => (float) Payment::whereMonth('payment_date', now()->month)->sum('amount'),
            'by_method' => Payment::query()->selectRaw('method, SUM(amount) as total')->groupBy('method')->get(),
            'recent' => Payment::with('member')->latest('payment_date')->limit(5)->get(),
        ]);
    }

    public function receipt(Payment $payment)
    {
        $payment->load(['member', 'plan', 'user']);
        $pdf = Pdf::loadView('pdf.receipt', ['payment' => $payment]);

        return $pdf->download("receipt-{$payment->receipt_number}.pdf");
    }
}
