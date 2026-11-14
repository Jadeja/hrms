<?php

declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class InsufficientLeaveBalanceException extends Exception
{
    public function render(Request $request): Response
    {
        if ($request->header('X-Inertia') || ! $request->expectsJson()) {
            return back()->with('error', $this->getMessage() ?: 'Insufficient leave balance.')->withErrors([
                'leave_type' => $this->getMessage() ?: 'Insufficient leave balance.',
            ]);
        }

        return new JsonResponse([
            'message' => $this->getMessage() ?: 'Insufficient leave balance.',
            'errors' => [
                'days' => [$this->getMessage() ?: 'Insufficient leave balance.'],
            ],
        ], Response::HTTP_UNPROCESSABLE_ENTITY);
    }
}
