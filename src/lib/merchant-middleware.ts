export interface RouteConfig {
  price: string
  currency: string
  network: string
  description: string
  bnplAccepted?: boolean
}

export interface MiddlewareConfig {
  routes: Record<string, RouteConfig>
}

export function agentTabMerchantMiddleware(config: MiddlewareConfig) {
  return (
    req: { method: string; path: string; headers: Record<string, string> },
    res: { status: (code: number) => { json: (body: unknown) => void } },
    next: () => void
  ) => {
    const routeKey = `${req.method} ${req.path}`
    const routeConfig = config.routes[routeKey]

    if (!routeConfig) {
      return next()
    }

    if (req.headers['x-payment']) {
      // Verify payment proof structure
      try {
        const proof = JSON.parse(req.headers['x-payment'])
        if (!proof.transactionId) {
          return res.status(402).json({
            statusCode: 402,
            error: 'Invalid payment proof: missing transactionId',
            paymentRequired: {
              ...routeConfig,
              bnplAccepted: routeConfig.bnplAccepted ?? true,
            },
          })
        }
      } catch {
        return res.status(402).json({
          statusCode: 402,
          error: 'Invalid payment proof format',
          paymentRequired: {
            ...routeConfig,
            bnplAccepted: routeConfig.bnplAccepted ?? true,
          },
        })
      }
      return next()
    }

    return res.status(402).json({
      statusCode: 402,
      paymentRequired: {
        ...routeConfig,
        bnplAccepted: routeConfig.bnplAccepted ?? true,
      },
    })
  }
}
