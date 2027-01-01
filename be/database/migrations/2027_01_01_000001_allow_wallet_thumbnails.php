<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('wallets', function (Blueprint $table) {
            $table->text('icon')->nullable()->change();
        });
    }

    public function down(): void
    {
        if (DB::table('wallets')->where('icon', 'like', 'data:image/%')->exists()) {
            throw new RuntimeException('Replace custom wallet images before rolling back.');
        }
        Schema::table('wallets', function (Blueprint $table) {
            $table->string('icon')->nullable()->change();
        });
    }
};
