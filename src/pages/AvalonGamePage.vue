<script setup lang="ts">
import type { AppRoute } from '../avalon/routes'
import AvalonPlayPage from './AvalonPlayPage.vue'
import AvalonRoomPage from './AvalonRoomPage.vue'
import AvalonSeatPage from './AvalonSeatPage.vue'
import '../avalon/avalon.css'

defineProps<{ route: AppRoute }>()
</script>

<template>
  <AvalonPlayPage v-if="route.name === 'avalon-play'" />
  <AvalonRoomPage
    v-else-if="route.name === 'avalon-room'"
    :key="route.code"
    :room-code="route.code"
    :player-count="route.count"
  />
  <AvalonSeatPage
    v-else-if="route.name === 'avalon-seat'"
    :key="`${route.code}-${route.seat}`"
    :room-code="route.code"
    :seat="route.seat"
    :seat-key="route.key"
  />
</template>
