<script setup lang="ts">
import type { CourseCenterApi } from '#/api/edu/courseCenter';

import { onMounted, onUnmounted, ref, watch } from 'vue';

interface Props {
  nodes: CourseCenterApi.GraphNode[];
  edges: CourseCenterApi.GraphEdge[];
  layout?: 'force' | 'dagre' | 'circular' | 'radial';
  height?: number;
}

const props = withDefaults(defineProps<Props>(), {
  layout: 'force',
  height: 460,
});

const emit = defineEmits<{
  nodeClick: [node: CourseCenterApi.GraphNode];
  edgeClick: [edge: CourseCenterApi.GraphEdge];
}>();

const container = ref<HTMLDivElement>();
let graph: any = null;
let nodeById = new Map<string, CourseCenterApi.GraphNode>();
let edgeById = new Map<string, CourseCenterApi.GraphEdge>();

const ENTITY_COLOR: Record<string, string> = {
  CONCEPT: '#5B8FF9',
  SYNTAX: '#5AD8A6',
  FUNCTION: '#F6BD16',
  ALGORITHM: '#E86452',
  DATA_STRUCTURE: '#6DC8EC',
  APPLICATION: '#945FB9',
  default: '#5B8FF9',
};

function toGraphData() {
  nodeById = new Map(props.nodes.map((n) => [String(n.id), n]));
  edgeById = new Map(props.edges.map((e, i) => [`edge-${i}`, e]));
  return {
    nodes: props.nodes.map((n) => ({
      id: String(n.id),
      style: {
        fill: ENTITY_COLOR[n.type || 'default'] || ENTITY_COLOR.default,
        labelText: n.label,
      },
      data: { node: n },
    })),
    edges: props.edges.map((e, i) => ({
      id: `edge-${i}`,
      source: String(e.source),
      target: String(e.target),
      style: { labelText: e.label || '' },
      data: { edge: e },
    })),
  };
}

async function initGraph() {
  if (!container.value) return;
  try {
    const G6 = await import('@antv/g6');
    graph = new G6.Graph({
      container: container.value,
      autoFit: 'view',
      layout: { type: props.layout },
      node: {
        style: {
          size: 36,
          stroke: '#fff',
          lineWidth: 2,
          labelFill: '#333',
          labelFontSize: 11,
          labelOffsetY: 28,
          labelBackground: true,
          labelBackgroundFill: '#fff',
          labelBackgroundOpacity: 0.85,
          labelPadding: [3, 6],
          labelRadius: 4,
        },
      },
      edge: {
        style: {
          stroke: '#c4c4c4',
          lineWidth: 1.5,
          labelFill: '#666',
          labelFontSize: 9,
          labelBackground: true,
          labelBackgroundFill: '#fff',
          labelBackgroundOpacity: 0.8,
          labelPadding: [2, 4],
          labelRadius: 2,
        },
      },
      behaviors: ['drag-canvas', 'zoom-canvas', 'drag-element'],
    });

    // G6 v5 事件对象没有 v4 的 evt.item.getModel()；
    // 用事件返回的元素 id 回查本地数据后再抛给父组件
    graph.on('node:click', (evt: any) => {
      const id = String(evt?.target?.id ?? '');
      const node = nodeById.get(id);
      if (node) emit('nodeClick', node);
    });
    graph.on('edge:click', (evt: any) => {
      const id = String(evt?.target?.id ?? '');
      const edge = edgeById.get(id);
      if (edge) emit('edgeClick', edge);
    });

    await renderData();
  } catch (error) {
    console.error('初始化课程图谱失败:', error);
  }
}

async function renderData() {
  if (!graph) return;
  if (props.nodes.length === 0) return;
  await graph.setData(toGraphData());
  await graph.render();
}

function updateLayout(layout: string) {
  if (!graph) return;
  graph.setLayout({ type: layout, animated: true });
  graph.layout();
}

function exportImage() {
  if (!graph) return;
  try {
    const dataURL = graph.toDataURL({
      type: 'image/png',
      backgroundColor: '#fff',
    });
    const link = document.createElement('a');
    link.download = 'course-graph.png';
    link.href = dataURL;
    link.click();
  } catch (error) {
    console.error('导出图谱图片失败:', error);
  }
}

defineExpose({ updateLayout, exportImage });

watch(
  () => [props.nodes, props.edges],
  () => {
    renderData();
  },
  { deep: true },
);

onMounted(() => {
  initGraph();
});

onUnmounted(() => {
  if (graph) {
    graph.destroy();
    graph = null;
  }
});
</script>

<template>
  <div
    ref="container"
    class="course-graph-canvas"
    :style="{ height: `${height}px` }"
  ></div>
</template>

<style scoped>
.course-graph-canvas {
  width: 100%;
  overflow: hidden;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
}
</style>
