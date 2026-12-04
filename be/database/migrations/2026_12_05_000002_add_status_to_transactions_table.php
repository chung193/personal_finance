<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->string('status')->default('completed')->after('amount');
        });

        $principalCategoryIds = DB::table('categories')
            ->whereIn('name', ['Đi vay', 'Cho vay'])
            ->pluck('id');

        if ($principalCategoryIds->isNotEmpty()) {
            DB::table('transactions')
                ->whereIn('category_id', $principalCategoryIds)
                ->update(['status' => 'pending']);
        }
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table) {
            $table->dropColumn('status');
        });
    }
};
