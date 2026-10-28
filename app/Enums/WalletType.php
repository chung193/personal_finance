<?php

namespace App\Enums;

enum WalletType: string
{
    case CASH = 'cash';
    case BANK = 'bank';
    case CREDIT_CARD = 'credit_card';
}
