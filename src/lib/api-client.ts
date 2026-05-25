const BASE_URL = ""

class ApiClient {
  private getToken(): string | null {
    if (typeof window === "undefined") return null
    return localStorage.getItem("token")
  }

  private async request<T>(method: string, url: string, body?: unknown): Promise<T> {
    const token = this.getToken()
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    }

    if (token) {
      headers["Authorization"] = `Bearer ${token}`
    }

    const response = await fetch(`${BASE_URL}${url}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    })

    if (response.status === 401) {
      localStorage.removeItem("token")
      localStorage.removeItem("user")
      if (typeof window !== "undefined") {
        window.location.href = "/login"
      }
      throw new Error("Unauthorized")
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: "Request failed" }))
      throw new Error(error.error || `Request failed with status ${response.status}`)
    }

    return response.json()
  }

  get<T>(url: string): Promise<T> {
    return this.request<T>("GET", url)
  }

  post<T>(url: string, body?: unknown): Promise<T> {
    return this.request<T>("POST", url, body)
  }

  patch<T>(url: string, body?: unknown): Promise<T> {
    return this.request<T>("PATCH", url, body)
  }

  put<T>(url: string, body?: unknown): Promise<T> {
    return this.request<T>("PUT", url, body)
  }

  delete<T>(url: string): Promise<T> {
    return this.request<T>("DELETE", url)
  }
}

export const api = new ApiClient()
