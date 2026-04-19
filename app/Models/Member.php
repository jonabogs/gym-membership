<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Member extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'member_id',
        'full_name',
        'gender',
        'age',
        'contact_number',
        'email',
        'address',
        'emergency_contact',
        'plan_id',
        'trainer_id',
        'start_date',
        'expiration_date',
        'status',
        'photo_path',
        'qr_code_token',
        'notes',
    ];

    protected $casts = [
        'start_date' => 'date',
        'expiration_date' => 'date',
        'age' => 'integer',
    ];

    protected static function booted(): void
    {
        static::creating(function (Member $member): void {
            $member->member_id ??= 'MBR-'.strtoupper(Str::random(8));
            $member->qr_code_token ??= (string) Str::uuid();
        });
    }

    public function plan(): BelongsTo
    {
        return $this->belongsTo(Plan::class);
    }

    public function trainer(): BelongsTo
    {
        return $this->belongsTo(Trainer::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function attendanceRecords(): HasMany
    {
        return $this->hasMany(Attendance::class);
    }

    public function renewals(): HasMany
    {
        return $this->hasMany(MembershipRenewal::class);
    }
}
