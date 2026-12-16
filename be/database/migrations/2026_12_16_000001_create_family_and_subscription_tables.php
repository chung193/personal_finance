<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('families', function (Blueprint $table) {
            $table->id();
            $table->foreignId('owner_id')->constrained('users')->cascadeOnDelete();
            $table->string('name');
            $table->string('invite', 32)->unique();
        });
        Schema::create('family_members', function (Blueprint $table) {
            $table->foreignId('family_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->primary(['family_id', 'user_id']);
        });
        Schema::create('family_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('family_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->string('type');
            $table->unsignedBigInteger('amount');
            $table->string('note');
            $table->index(['family_id', 'date']);
        });
        Schema::create('subscriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->unsignedBigInteger('amount');
            $table->unsignedSmallInteger('months');
            $table->date('due');
            $table->unsignedSmallInteger('anchor_day');
            $table->unsignedSmallInteger('lead');
        });
    }

    public function down(): void
    {
        foreach (['subscriptions', 'family_entries', 'family_members', 'families'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
