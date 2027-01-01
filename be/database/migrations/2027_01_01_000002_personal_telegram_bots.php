<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('telegram_connections', function (Blueprint $table) {
            $table->string('bot_id', 24)->nullable()->unique();
            $table->string('bot_username', 64)->nullable();
            $table->text('bot_token')->nullable();
            $table->string('secret_hash', 64)->nullable()->unique();
        });
        Schema::create('telegram_receipts', function (Blueprint $table) {
            $table->foreignId('connection_id')->constrained('telegram_connections')->cascadeOnDelete();
            $table->unsignedBigInteger('message_id');
            $table->primary(['connection_id', 'message_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('telegram_receipts');
        Schema::table('telegram_connections', function (Blueprint $table) {
            $table->dropUnique(['bot_id']);
            $table->dropUnique(['secret_hash']);
            $table->dropColumn(['bot_id', 'bot_username', 'bot_token', 'secret_hash']);
        });
    }
};
