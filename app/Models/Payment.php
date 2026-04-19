<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class Payment extends Model
{
    protected $fillable = [
        'payment_id',
        'receipt_number',
        'member_id',
        'plan_id',
        'user_id',
        'amount',
        'payment_date',
        'method',
        'status',
        'notes',
    ];

    protected $casts = [
        'payment_date' => 'date',
        'amount' => 'decimal:2',
    ];

    protected static function booted(): void
    {
        static::creating(function (Payment $payment): void {
            $suffix = strtoupper(Str::random(10));
            $payment->payment_id ??= 'PAY-'.$suffix;
            $payment->receipt_number ??= 'REC-'.strtoupper(Str::random(10));
        });
    }

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
