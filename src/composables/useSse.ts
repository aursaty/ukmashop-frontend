import { onBeforeUnmount, ref } from 'vue'

type SseEventRecord = {
  event: string
  data: string
  receivedAt: string
}

export function useSse() {
  const events = ref<SseEventRecord[]>([])
  const status = ref<'disconnected' | 'connecting' | 'connected'>('disconnected')
  let source: EventSource | null = null

  const pushEvent = (event: string, data: string) => {
    events.value.unshift({
      event,
      data,
      receivedAt: new Date().toISOString(),
    })
    events.value = events.value.slice(0, 100)
  }

  const connect = (url: string) => {
    disconnect()
    status.value = 'connecting'
    source = new EventSource(url)

    source.onopen = () => {
      status.value = 'connected'
      pushEvent('system.connected', `Connected to ${url}`)
    }

    source.onerror = () => {
      status.value = 'disconnected'
      pushEvent('system.error', 'SSE connection error')
    }

    source.onmessage = (event) => {
      pushEvent('message', event.data)
    }

    const namedEvents = [
      'queue.position',
      'cart.item.reserved',
      'cart.item.expired',
      'cart.add.failed',
      'product.stock.updated',
    ]

    for (const eventName of namedEvents) {
      source.addEventListener(eventName, (event) => {
        if (event instanceof MessageEvent) {
          pushEvent(eventName, event.data)
        }
      })
    }
  }

  const disconnect = () => {
    if (source) {
      source.close()
      source = null
      status.value = 'disconnected'
      pushEvent('system.disconnected', 'SSE disconnected')
    }
  }

  onBeforeUnmount(() => {
    disconnect()
  })

  return {
    events,
    status,
    connect,
    disconnect,
  }
}
