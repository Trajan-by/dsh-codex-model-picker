/**
 * Host half of `dsh-codex-model-picker`.
 *
 * 这个插件只替换网页端 composer 的模型选择槽位（`conversation.input.model`），
 * 没有服务端逻辑；保留一个空的 apply 让 Cordis 能把它作为 bundle 行加载。
 */
export const name = 'dsh-codex-model-picker';

export function apply() {}
