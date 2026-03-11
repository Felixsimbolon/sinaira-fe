<script setup lang="ts">
import { computed } from 'vue'

interface TypographyProps {
  variant?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 's1' | 's2' | 'b1' | 'b2' | 'b3' | 'b4' | 'c1' | 'c2' | 'c3' | 'label'
  color?: string
  as?: string
}

const props = withDefaults(defineProps<TypographyProps>(), {
  variant: 'b1',
  color: 'text-grey-900',
  as: 'p'
})

const variantClasses = {
  h1: 'font-inter text-[48px] leading-[58px] font-semibold',
  h2: 'font-inter text-[40px] leading-[48px] font-semibold',
  h3: 'font-inter text-[32px] leading-[38px] font-semibold',
  h4: 'font-inter text-[28px] leading-[34px] font-semibold',
  h5: 'font-inter text-[24px] leading-[28px] font-semibold',
  s1: 'font-inter text-[18px] leading-[28px] font-semibold',
  s2: 'font-inter text-[16px] leading-[24px] font-semibold',
  b1: 'font-inter text-[16px] leading-[24px] font-normal',
  b2: 'font-inter text-[16px] leading-[24px] font-medium',
  b3: 'font-inter text-[14px] leading-[20px] font-normal',
  b4: 'font-inter text-[14px] leading-[20px] font-medium',
  c1: 'font-inter text-[12px] leading-[16px] font-normal',
  c2: 'font-inter text-[12px] leading-[16px] font-medium',
  c3: 'font-inter text-[10px] leading-[14px] font-medium',
  label: 'font-inter text-[12px] leading-[16px] font-medium',
}


const classes = computed(() => {
  return [
    variantClasses[props.variant],
    props.color,
    'whitespace-pre-wrap'
  ].join(' ')
})

const componentTag = computed(() => {
  if (props.as) return props.as
  if (props.variant.startsWith('h')) return props.variant
  return 'p'
})
</script>

<template>
  <component :is="componentTag" :class="classes" >
    <slot />
  </component>
</template>
