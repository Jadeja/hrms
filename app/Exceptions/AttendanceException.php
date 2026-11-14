<?php

declare(strict_types=1);

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AttendanceException extends Exception
{
    public function render(Request $request): Response
    {
        if ($request->header('X-Inertia') || ! $request->expectsJson()) {
            return back()->with('error', $this->getMessage())->withErrors([
                'attendance' => $this->getMessage(),
            ]);
        }

        return new JsonResponse([
            'message' => $this->getMessage(),
            'errors' => [
                'attendance' => [$this->getMessage()],
            ],
        ], Response::HTTP_UNPROCESSABLE_ENTITY);
    }
}
