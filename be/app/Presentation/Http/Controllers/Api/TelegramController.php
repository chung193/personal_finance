<?php

namespace App\Presentation\Http\Controllers\Api;

use App\Domain\Contracts\TelegramServiceInterface;
use App\Domain\Contracts\TelegramWebhookServiceInterface;
use App\Domain\Exceptions\OperationFailed;
use App\Presentation\Http\Requests\TelegramLinkRequest;
use App\Presentation\Http\Requests\TelegramSettingsRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TelegramController extends BaseController
{
    public function __construct(private TelegramServiceInterface $service) {}

    public function settings(): JsonResponse
    {
        return $this->successResponse($this->service->settings($this->currentUserId()));
    }

    public function saveSettings(TelegramSettingsRequest $request): JsonResponse
    {
        $this->service->saveSettings($this->currentUserId(), $request->validated());

        return $this->successResponse(['saved' => true]);
    }

    public function link(TelegramLinkRequest $request): JsonResponse
    {
        try {
            return $this->successResponse($this->service->link($this->currentUserId(), $request->validated('bot_token')));
        } catch (OperationFailed $error) {
            return $this->errorResponse($error->getMessage(), $error->getCode());
        }
    }

    public function disconnect(): JsonResponse
    {
        $this->service->disconnect($this->currentUserId());

        return $this->successResponse(['disconnected' => true]);
    }

    public function webhook(Request $request, TelegramWebhookServiceInterface $service): JsonResponse
    {
        $ok = $service->handle((string) $request->header('X-Telegram-Bot-Api-Secret-Token'), $request->only('message', 'callback_query'));

        return response()->json(['ok' => $ok], $ok ? 200 : 403);
    }
}
