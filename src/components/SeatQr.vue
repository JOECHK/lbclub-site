<script setup lang="ts">
import { ref, watch } from 'vue'
import QRCode from 'qrcode'

const props = withDefaults(defineProps<{ value: string; size?: number }>(), { size: 168 })
const source = ref('')

watch(
  () => [props.value, props.size] as const,
  async ([value, size]) => {
    try {
      source.value = await QRCode.toDataURL(value, {
        width: size,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#1b1125', light: '#f1d795' },
      })
    } catch {
      source.value = ''
    }
  },
  { immediate: true },
)
</script>

<template>
  <img v-if="source" class="seat-qr" :src="source" :width="size" :height="size" alt="扫码进入我的座位" />
  <span v-else class="seat-qr-pending">二维码生成中…</span>
</template>
