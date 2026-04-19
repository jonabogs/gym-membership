<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MembershipRenewal extends Model
{
    protected $fillable = [
        'member_id',
        'plan_id',
        'renewed_by',
        'previous_expiration_date',
        'new_expiration_date',
        'amount',
        'notes',
    ];

    protected $casts = [
        'previous_expiration_date' => 'date',
        'new_expiration_date' => 'date',
        'amount' => 'decimal:2',
    ];

    public function member(): BelongsTo
    {
        return $this->belongsTo(Member::class);
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }
}
