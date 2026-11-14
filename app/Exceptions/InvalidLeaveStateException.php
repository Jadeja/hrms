<?php

declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class InvalidLeaveStateException extends Exception
{
    public function render(Request $request): Response
    {
        if ($request->header('X-Inertia') || ! $request->expectsJson()) {
            return back()->with('error', $this->getMessage() ?: 'Invalid leave request state.')->withErrors([
                'status' => [$this->getMessage() ?: 'The leave request cannot be processed in its current status.'],
            ]);
        }

        return new JsonResponse([
            'message' => $this->getMessage() ?: 'Invalid leave request state.',
            'errors' => [
                'status' => [$this->getMessage() ?: 'The leave request cannot be processed in its current status.'],
            ],
        ], Response::HTTP_UNPROCESSABLE_ENTITY);
    }
}
