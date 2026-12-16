<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('family_members', function (Blueprint $table) {
            $table->boolean('legacy_member')->default(false);
            $table->date('joined_on')->default(now('Asia/Ho_Chi_Minh')->toDateString());
        });
        DB::table('family_members')->update(['legacy_member' => true]);
        Schema::table('wallets', function (Blueprint $table) {
            $table->foreignId('family_id')->nullable()->constrained('families')->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('wallets', fn (Blueprint $table) => $table->dropConstrainedForeignId('family_id'));
        Schema::table('family_members', fn (Blueprint $table) => $table->dropColumn(['joined_on', 'legacy_member']));
    }
};
