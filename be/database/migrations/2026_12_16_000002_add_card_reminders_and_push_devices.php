<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->foreignId('wallet_id')->nullable()->unique()->constrained()->cascadeOnDelete();
        });
        Schema::create('push_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('fingerprint', 64)->unique();
            $table->text('token');
            $table->date('sent_on')->nullable();
            $table->timestamp('updated_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('push_devices');
        Schema::table('subscriptions', function (Blueprint $table) {
            $table->dropUnique(['wallet_id']);
            $table->dropConstrainedForeignId('wallet_id');
        });
    }
};
