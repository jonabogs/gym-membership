<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Trainer extends Model
{
    protected $fillable = [
        'full_name',
        'email',
        'contact_number',
        'specialty',
        'bio',
        'monthly_rate',
        'status',
        'hire_date',
        'photo_path',
    ];

    protected $casts = [
        'monthly_rate' => 'decimal:2',
        'hire_date' => 'date',
    ];

    public function members(): HasMany
    {
        return $this->hasMany(Member::class);
    }
}
