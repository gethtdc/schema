import type { HTDCInlineNode } from "./inlines";
import type { HTDCMarkNode } from "./marks";

export type HTDCASTNode = HTDCBlockNode | HTDCInlineNode | HTDCMarkNode;

export interface HTDCBlockNode {
    type: string,
    id?: string,
    [key: string]: any
}

export interface HTDCContainerNode extends HTDCBlockNode {
    type: 'section' | 'abstract' | 'blockquote' | 'figure' | 'list',
    contents?: HTDCASTNode
}

export interface HTDCSectionNode extends HTDCContainerNode {
    type: 'section'
}

export interface HTDCAbstractNode extends HTDCContainerNode {
    type: 'abstract'
}

export interface HTDCBlockquoteNode extends HTDCContainerNode {
    type: 'blockquote',
    config?: {
        attribution: string,
        [key: string]: any
    }
}

export interface HTDCFigureNode extends HTDCContainerNode {
    type: 'figure',
    caption?: HTDCBlockNode[],
    config?: {
        label?: string,
        numbered?: boolean,
        [key: string]: any
    }
}

export type UnorderedListTypes = 'disc' | 'circle' | 'square';
export type OrderedListTypes = 'decimal' | 'lower-alpha' | 'upper-alpha' | 'lower-roman' | 'upper-roman';
export type ListTypes = UnorderedListTypes | OrderedListTypes;

export interface HTDCListNode extends HTDCContainerNode {
    type: 'list',
    config?: {
        ordered?: boolean,
        start?: number,
        style?: ListTypes,
        [key: string]: any
    }
}
