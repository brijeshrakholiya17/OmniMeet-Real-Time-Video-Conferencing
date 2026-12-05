import React, { useEffect, useRef, useState } from 'react';

const PRESET_COLORS = [
    { hex: '#0F172A', label: 'Obsidian Ink' },
    { hex: '#2563EB', label: 'Cobalt' },
    { hex: '#006C49', label: 'Emerald' },
    { hex: '#BC4800', label: 'Amber' },
    { hex: '#93000A', label: 'Crimson' },
    { hex: '#B4C5FF', label: 'Sky' },
    { hex: '#4EDEA3', label: 'Mint' },
];

export default function Whiteboard({ socket, room, initialHistory, onStrokeAdded, onClearBoard, onUndo, onClose }) {
    const canvasRef = useRef(null);
    const contextRef = useRef(null);
    const containerRef = useRef(null);
    const lastPosRef = useRef({ x: 0, y: 0 });
    const startPosRef = useRef({ x: 0, y: 0 });
    const currentPosRef = useRef({ x: 0, y: 0 });
    const currentStrokeIdRef = useRef(null);

    const [isDrawing, setIsDrawing] = useState(false);
    const [activeTool, setActiveTool] = useState('pen'); // 'pen', 'line', 'rectangle', 'circle', 'eraser'
    const [color, setColor] = useState('#0F172A');
    const [brushSize, setBrushSize] = useState(4);
    const [eraserSize, setEraserSize] = useState(24);
    const [isEraser, setIsEraser] = useState(false);
    const [brushType] = useState('solid');
    const [localHistory, setLocalHistory] = useState(initialHistory || []);
    const [redoStack, setRedoStack] = useState([]);
    const [clearDialogOpen, setClearDialogOpen] = useState(false);
    const [isToolsOpenMobile, setIsToolsOpenMobile] = useState(true);

    const localHistoryRef = useRef(localHistory);
    useEffect(() => {
        localHistoryRef.current = localHistory;
    }, [localHistory]);

    useEffect(() => {
        setLocalHistory(initialHistory || []);
    }, [initialHistory]);

    // Close clear confirmation dialog on Escape
    useEffect(() => {
        if (!clearDialogOpen) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setClearDialogOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [clearDialogOpen]);

    // Draw single normalized stroke/segment on canvas
    const drawNormalizedShape = (stroke) => {
        const canvas = canvasRef.current;
        const ctx = contextRef.current;
        if (!canvas || !ctx || !stroke) return;

        const dpr = window.devicePixelRatio || 1;
        const width = canvas.clientWidth || (canvas.width / dpr);
        const height = canvas.clientHeight || (canvas.height / dpr);

        const x0 = stroke.x0 * width;
        const y0 = stroke.y0 * height;
        const x1 = stroke.x1 * width;
        const y1 = stroke.y1 * height;
        const size = (stroke.size || 0.005) * width;
        const tool = stroke.tool || (stroke.isEraser ? 'eraser' : 'pen');

        ctx.save();
        ctx.beginPath();

        if (tool === 'eraser' || stroke.isEraser) {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.strokeStyle = 'rgba(0,0,0,1)';
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = stroke.color || '#0F172A';
        }

        ctx.lineWidth = Math.max(1.5, size);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (stroke.brushType === 'highlighter' && tool !== 'eraser') {
            ctx.globalAlpha = 0.35;
        } else {
            ctx.globalAlpha = 1.0;
        }

        if (stroke.brushType === 'dashed' && tool !== 'eraser') {
            const dashScale = Math.max(1, width / 1200);
            ctx.setLineDash([8 * dashScale, 10 * dashScale]);
        } else {
            ctx.setLineDash([]);
        }

        if (tool === 'line') {
            ctx.moveTo(x0, y0);
            ctx.lineTo(x1, y1);
            ctx.stroke();
        } else if (tool === 'rectangle') {
            const rectW = x1 - x0;
            const rectH = y1 - y0;
            ctx.strokeRect(x0, y0, rectW, rectH);
        } else if (tool === 'circle') {
            const radius = Math.sqrt(Math.pow(x1 - x0, 2) + Math.pow(y1 - y0, 2));
            ctx.arc(x0, y0, radius, 0, 2 * Math.PI);
            ctx.stroke();
        } else {
            // Pen / Eraser smooth curve
            ctx.moveTo(x0, y0);
            if (stroke.cx !== undefined && stroke.cy !== undefined) {
                ctx.quadraticCurveTo(stroke.cx * width, stroke.cy * height, x1, y1);
            } else {
                const midX = (x0 + x1) / 2;
                const midY = (y0 + y1) / 2;
                ctx.quadraticCurveTo(x0, y0, midX, midY);
            }
            ctx.stroke();
        }

        ctx.closePath();
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
    };

    // Redraw entire history buffer
    const redrawHistory = (historyToDraw = null) => {
        const canvas = canvasRef.current;
        const ctx = contextRef.current;
        if (!canvas || !ctx) return;

        const dpr = window.devicePixelRatio || 1;
        ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
        const list = historyToDraw || localHistoryRef.current || [];
        list.forEach(stroke => {
            drawNormalizedShape(stroke);
        });
    };

    // ResizeObserver for dynamic High-DPI canvas
    useEffect(() => {
        const container = containerRef.current;
        const canvas = canvasRef.current;
        if (!container || !canvas) return;

        const resizeObserver = new ResizeObserver((entries) => {
            for (let entry of entries) {
                const { width, height } = entry.contentRect;
                if (width === 0 || height === 0) return;
                const dpr = window.devicePixelRatio || 1;

                canvas.width = Math.floor(width * dpr);
                canvas.height = Math.floor(height * dpr);
                canvas.style.width = '100%';
                canvas.style.height = '100%';

                const ctx = canvas.getContext('2d');
                ctx.scale(dpr, dpr);
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                contextRef.current = ctx;

                redrawHistory();
            }
        });

        resizeObserver.observe(container);

        return () => {
            resizeObserver.disconnect();
        };
    }, []);

    // Socket sync listeners
    useEffect(() => {
        if (!socket) return;

        const handleWhiteboardStroke = (data) => {
            if (!canvasRef.current || !contextRef.current || !data) return;
            try {
                drawNormalizedShape(data);
                setLocalHistory(prev => [...prev, data]);
            } catch (err) {
                console.warn("Whiteboard stroke render suppressed:", err);
            }
        };

        const handleWhiteboardState = (state) => {
            if (!Array.isArray(state)) return;
            try {
                setLocalHistory(state);
                setRedoStack([]);
                redrawHistory(state);
            } catch (err) {
                console.warn("Whiteboard state sync suppressed:", err);
            }
        };

        const handleWhiteboardClear = () => {
            try {
                const canvas = canvasRef.current;
                const ctx = contextRef.current;
                if (canvas && ctx) {
                    const dpr = window.devicePixelRatio || 1;
                    ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);
                }
                setLocalHistory([]);
                setRedoStack([]);
            } catch (err) {
                console.warn("Whiteboard clear suppressed:", err);
            }
        };

        socket.on('whiteboard-stroke', handleWhiteboardStroke);
        socket.on('whiteboard-state', handleWhiteboardState);
        socket.on('whiteboard-clear', handleWhiteboardClear);

        return () => {
            socket.off('whiteboard-stroke', handleWhiteboardStroke);
            socket.off('whiteboard-state', handleWhiteboardState);
            socket.off('whiteboard-clear', handleWhiteboardClear);
        };
    }, [socket]);

    const getPhysicalCoordinates = (e) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const startDrawing = (e) => {
        const { x, y } = getPhysicalCoordinates(e);
        setIsDrawing(true);
        lastPosRef.current = { x, y };
        startPosRef.current = { x, y };
        currentPosRef.current = { x, y };
        currentStrokeIdRef.current = 'strk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
    };

    const draw = (e) => {
        if (!isDrawing) return;
        const { x, y } = getPhysicalCoordinates(e);
        currentPosRef.current = { x, y };

        const canvas = canvasRef.current;
        if (!canvas) return;

        const width = canvas.clientWidth || 1;
        const height = canvas.clientHeight || 1;
        const activeColor = isEraser ? '#ffffff' : color;
        const activeSize = isEraser ? eraserSize : brushSize;

        if (activeTool === 'line' || activeTool === 'rectangle' || activeTool === 'circle') {
            redrawHistory();
            const strokePreview = {
                strokeId: currentStrokeIdRef.current,
                tool: activeTool,
                x0: startPosRef.current.x / width,
                y0: startPosRef.current.y / height,
                x1: x / width,
                y1: y / height,
                color: activeColor,
                size: activeSize / width,
                brushType: brushType,
                isEraser: isEraser
            };
            drawNormalizedShape(strokePreview);
            return;
        }

        const { x: x0, y: y0 } = lastPosRef.current;
        const midX = (x0 + x) / 2;
        const midY = (y0 + y) / 2;

        const strokeData = {
            strokeId: currentStrokeIdRef.current,
            tool: activeTool,
            x0: x0 / width,
            y0: y0 / height,
            x1: midX / width,
            y1: midY / height,
            cx: x0 / width,
            cy: y0 / height,
            color: activeColor,
            size: activeSize / width,
            brushType: isEraser ? 'solid' : brushType,
            isEraser: isEraser
        };

        drawNormalizedShape(strokeData);

        if (socket) socket.emit('whiteboard-stroke', strokeData);
        if (onStrokeAdded) onStrokeAdded(strokeData);

        setLocalHistory(prev => [...prev, strokeData]);
        setRedoStack([]);
        lastPosRef.current = { x: midX, y: midY };
    };

    const stopDrawing = () => {
        if (!isDrawing) return;

        const canvas = canvasRef.current;
        if (canvas && (activeTool === 'line' || activeTool === 'rectangle' || activeTool === 'circle')) {
            const width = canvas.clientWidth || 1;
            const height = canvas.clientHeight || 1;
            const activeColor = isEraser ? '#ffffff' : color;
            const activeSize = isEraser ? eraserSize : brushSize;

            const strokeData = {
                strokeId: currentStrokeIdRef.current,
                tool: activeTool,
                x0: startPosRef.current.x / width,
                y0: startPosRef.current.y / height,
                x1: currentPosRef.current.x / width,
                y1: currentPosRef.current.y / height,
                color: activeColor,
                size: activeSize / width,
                brushType: brushType,
                isEraser: isEraser
            };

            drawNormalizedShape(strokeData);
            if (socket) socket.emit('whiteboard-stroke', strokeData);
            if (onStrokeAdded) onStrokeAdded(strokeData);
            setLocalHistory(prev => [...prev, strokeData]);
            setRedoStack([]);
        }

        setIsDrawing(false);
    };

    const startDrawingTouch = (e) => {
        if (e.touches.length === 1) {
            const touch = e.touches[0];
            const { x, y } = getPhysicalCoordinates(touch);
            setIsDrawing(true);
            lastPosRef.current = { x, y };
            startPosRef.current = { x, y };
            currentPosRef.current = { x, y };
            currentStrokeIdRef.current = 'strk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        }
    };

    const drawTouch = (e) => {
        if (!isDrawing || e.touches.length !== 1) return;
        e.preventDefault();

        const touch = e.touches[0];
        const { x, y } = getPhysicalCoordinates(touch);
        currentPosRef.current = { x, y };

        const canvas = canvasRef.current;
        if (!canvas) return;

        const width = canvas.clientWidth || 1;
        const height = canvas.clientHeight || 1;
        const activeColor = isEraser ? '#ffffff' : color;
        const activeSize = isEraser ? eraserSize : brushSize;

        if (activeTool === 'line' || activeTool === 'rectangle' || activeTool === 'circle') {
            redrawHistory();
            const strokePreview = {
                strokeId: currentStrokeIdRef.current,
                tool: activeTool,
                x0: startPosRef.current.x / width,
                y0: startPosRef.current.y / height,
                x1: x / width,
                y1: y / height,
                color: activeColor,
                size: activeSize / width,
                brushType: brushType,
                isEraser: isEraser
            };
            drawNormalizedShape(strokePreview);
            return;
        }

        const { x: x0, y: y0 } = lastPosRef.current;
        const midX = (x0 + x) / 2;
        const midY = (y0 + y) / 2;

        const strokeData = {
            strokeId: currentStrokeIdRef.current,
            tool: activeTool,
            x0: x0 / width,
            y0: y0 / height,
            x1: midX / width,
            y1: midY / height,
            cx: x0 / width,
            cy: y0 / height,
            color: activeColor,
            size: activeSize / width,
            brushType: isEraser ? 'solid' : brushType,
            isEraser: isEraser
        };

        drawNormalizedShape(strokeData);

        if (socket) socket.emit('whiteboard-stroke', strokeData);
        if (onStrokeAdded) onStrokeAdded(strokeData);

        setLocalHistory(prev => [...prev, strokeData]);
        setRedoStack([]);
        lastPosRef.current = { x: midX, y: midY };
    };

    // Atomic full-stroke Undo
    const handleUndo = () => {
        if (localHistory.length === 0) return;

        const lastItem = localHistory[localHistory.length - 1];
        let remainingHistory = [];
        let poppedGroup = [];

        if (lastItem && lastItem.strokeId) {
            const targetStrokeId = lastItem.strokeId;
            let splitIndex = localHistory.length - 1;
            while (splitIndex >= 0 && localHistory[splitIndex].strokeId === targetStrokeId) {
                splitIndex--;
            }
            remainingHistory = localHistory.slice(0, splitIndex + 1);
            poppedGroup = localHistory.slice(splitIndex + 1);
        } else {
            remainingHistory = localHistory.slice(0, -1);
            poppedGroup = [lastItem];
        }

        setRedoStack(prev => [...prev, poppedGroup]);
        setLocalHistory(remainingHistory);
        redrawHistory(remainingHistory);

        if (socket) {
            socket.emit('whiteboard-sync-full', remainingHistory);
        }
        if (onUndo) onUndo(remainingHistory);
    };

    // Atomic full-stroke Redo
    const handleRedo = () => {
        if (redoStack.length === 0) return;

        const newRedoStack = [...redoStack];
        const itemsToRestore = newRedoStack.pop();
        const restoredArray = Array.isArray(itemsToRestore) ? itemsToRestore : [itemsToRestore];

        const newHistory = [...localHistory, ...restoredArray];
        setRedoStack(newRedoStack);
        setLocalHistory(newHistory);
        redrawHistory(newHistory);

        if (socket) {
            socket.emit('whiteboard-sync-full', newHistory);
        }
    };

    const handleClear = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = contextRef.current;
        if (!ctx) return;
        const dpr = window.devicePixelRatio || 1;
        ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

        if (socket) socket.emit('whiteboard-clear');
        setLocalHistory([]);
        setRedoStack([]);
        if (onClearBoard) onClearBoard();
    };

    const handleDownload = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = canvas.width;
        exportCanvas.height = canvas.height;
        const expCtx = exportCanvas.getContext('2d');

        expCtx.fillStyle = '#F8FAFC';
        expCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
        expCtx.drawImage(canvas, 0, 0);

        const link = document.createElement('a');
        link.download = `OmniMeet-Whiteboard-${new Date().toISOString().slice(0, 10)}.png`;
        link.href = exportCanvas.toDataURL('image/png');
        link.click();
    };

    const selectTool = (toolName) => {
        setActiveTool(toolName);
        setIsEraser(toolName === 'eraser');
    };

    const currentStrokeSize = isEraser ? eraserSize : brushSize;

    const toolButtons = [
        { id: 'pen', icon: 'edit', label: 'Pen (Freehand)' },
        { id: 'line', icon: 'pen_size_2', label: 'Line' },
        { id: 'rectangle', icon: 'rectangle', label: 'Rectangle' },
        { id: 'circle', icon: 'circle', label: 'Circle' },
        { id: 'eraser', icon: 'ink_eraser', label: 'Precision Eraser' },
    ];

    return (
        <div className="w-full h-full flex flex-col rounded-md overflow-hidden border border-outline-variant bg-surface-container-lowest">
            {/* Whiteboard Header Bar */}
            <header className="h-12 px-4 bg-surface border-b border-outline-variant flex items-center justify-between gap-3 shrink-0 z-20">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">draw</span>
                    </span>
                    <span className="font-headline text-title-md text-on-surface truncate">Whiteboard</span>
                    <span className="hidden sm:inline-flex font-mono text-mono-sm text-secondary bg-secondary-container/30 px-2.5 py-0.5 rounded-full shrink-0">
                        SYNCED LIVE
                    </span>
                </div>

                {onClose && (
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close whiteboard and return to video grid"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container-high text-on-surface border border-outline-variant hover:bg-surface-bright transition-colors duration-state-change shrink-0"
                    >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
                        <span className="font-label text-label-md whitespace-nowrap">Back to Grid</span>
                    </button>
                )}
            </header>

            {/* High-DPI Vector Whiteboard Stage */}
            <div
                ref={containerRef}
                className="flex-1 relative bg-whiteboard-surface text-on-whiteboard-surface overflow-hidden min-h-0"
                style={{
                    backgroundImage: 'radial-gradient(#CBD5E1 1.25px, transparent 1.25px)',
                    backgroundSize: '24px 24px',
                }}
            >
                {/* Floating / Dockable Tool Palette */}
                <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-auto z-20 flex flex-col items-start gap-2 pointer-events-none">
                    {/* Mobile Collapse / Expand Toggle */}
                    <button
                        type="button"
                        onClick={() => setIsToolsOpenMobile(prev => !prev)}
                        className="md:hidden pointer-events-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-surface-container-high text-on-surface border border-outline-variant shadow-lg font-label text-label-md"
                    >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            {isToolsOpenMobile ? 'close' : 'tune'}
                        </span>
                        <span>{isToolsOpenMobile ? 'Hide Tools' : 'Show Tools'}</span>
                    </button>

                    {/* Main Toolbar */}
                    <div
                        className={`${
                            isToolsOpenMobile ? 'flex' : 'hidden md:flex'
                        } pointer-events-auto flex-wrap items-center gap-2.5 sm:gap-3 px-3 sm:px-3.5 py-2 rounded-lg bg-surface-container-high/95 backdrop-blur-md text-on-surface border border-outline-variant shadow-2xl max-w-full`}
                    >
                        {/* Drawing Tools */}
                        <div className="flex items-center gap-1 pr-2.5 sm:pr-3 border-r border-outline-variant">
                            {toolButtons.map((tool) => {
                                const isActive = activeTool === tool.id;
                                const isEraserActive = tool.id === 'eraser' && isEraser;
                                return (
                                    <button
                                        key={tool.id}
                                        type="button"
                                        onClick={() => selectTool(tool.id)}
                                        title={tool.label}
                                        aria-label={tool.label}
                                        className={`p-2 rounded transition-colors duration-state-change ${
                                            isEraserActive
                                                ? 'bg-error-container text-on-error-container'
                                                : isActive
                                                ? 'bg-primary-container text-on-primary-container'
                                                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-bright'
                                        }`}
                                    >
                                        <span className="material-symbols-outlined text-[18px]">{tool.icon}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {/* 7 Curated Preset Colors */}
                        <div className="flex items-center gap-1.5 pr-2.5 sm:pr-3 border-r border-outline-variant" aria-label="Stroke colors">
                            {PRESET_COLORS.map((c) => {
                                const isSelected = color === c.hex && !isEraser;
                                return (
                                    <button
                                        key={c.hex}
                                        type="button"
                                        onClick={() => {
                                            setColor(c.hex);
                                            setIsEraser(false);
                                            if (activeTool === 'eraser') setActiveTool('pen');
                                        }}
                                        title={c.label}
                                        aria-label={c.label}
                                        style={{ backgroundColor: c.hex }}
                                        className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                                            isSelected
                                                ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface-container-high scale-110'
                                                : 'border border-outline-variant hover:scale-105'
                                        }`}
                                    />
                                );
                            })}
                        </div>

                        {/* Stroke / Eraser Width Slider */}
                        <div className="flex items-center gap-2 pr-2.5 sm:pr-3 border-r border-outline-variant">
                            <span className="font-label text-label-sm text-on-surface-variant">Width</span>
                            <input
                                type="range"
                                min={1}
                                max={isEraser ? 60 : 25}
                                value={currentStrokeSize}
                                onChange={(e) => {
                                    const val = Number(e.target.value);
                                    if (isEraser) setEraserSize(val);
                                    else setBrushSize(val);
                                }}
                                aria-label="Stroke width"
                                className="w-20 accent-primary-container cursor-pointer"
                            />
                            <span className="font-mono text-mono-sm text-on-surface tabular-nums w-8">
                                {currentStrokeSize}px
                            </span>
                        </div>

                        {/* Atomic Undo / Redo */}
                        <div className="flex items-center gap-1 pr-2.5 sm:pr-3 border-r border-outline-variant">
                            <button
                                type="button"
                                onClick={handleUndo}
                                disabled={localHistory.length === 0}
                                title="Undo Full Stroke"
                                aria-label="Undo last stroke"
                                className="p-2 rounded text-on-surface hover:bg-surface-bright disabled:text-outline disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[18px]">undo</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleRedo}
                                disabled={redoStack.length === 0}
                                title="Redo Full Stroke"
                                aria-label="Redo stroke"
                                className="p-2 rounded text-on-surface hover:bg-surface-bright disabled:text-outline disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[18px]">redo</span>
                            </button>
                        </div>

                        {/* Board Actions: Clear & Export PNG */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setClearDialogOpen(true)}
                                title="Clear Whiteboard"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-error-container text-on-error-container hover:brightness-110 font-label text-label-md transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">delete_sweep</span>
                                <span>Clear</span>
                            </button>
                            <button
                                type="button"
                                onClick={handleDownload}
                                title="Export High-Res PNG"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-primary-container text-on-primary-container hover:brightness-110 font-label text-label-md transition-colors duration-state-change"
                            >
                                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">download</span>
                                <span>Export PNG</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* High-Resolution Vector Canvas */}
                <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={draw}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawingTouch}
                    onTouchMove={drawTouch}
                    onTouchEnd={stopDrawing}
                    style={{
                        width: '100%',
                        height: '100%',
                        touchAction: 'none',
                        cursor: isEraser ? 'crosshair' : activeTool === 'pen' ? 'crosshair' : 'default',
                        display: 'block',
                    }}
                />
            </div>

            {/* Clear Confirmation Alert Dialog */}
            {clearDialogOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    role="alertdialog"
                    aria-modal="true"
                    aria-labelledby="clear-title"
                    aria-describedby="clear-desc"
                >
                    <div className="fixed inset-0 bg-surface-dim/80 backdrop-blur-sm" onClick={() => setClearDialogOpen(false)}></div>
                    <div className="relative z-10 rounded-lg bg-surface-container-high text-on-surface border border-outline-variant p-6 max-w-md w-full shadow-2xl">
                        <header className="mb-3">
                            <h2 id="clear-title" className="font-headline text-headline-sm text-on-surface">
                                Clear Whiteboard?
                            </h2>
                        </header>
                        <div id="clear-desc" className="mb-6">
                            <p className="font-body text-body-md text-on-surface-variant">
                                This will completely erase all drawing paths and shapes for everyone in the room. This action cannot be undone.
                            </p>
                        </div>
                        <footer className="flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setClearDialogOpen(false)}
                                className="px-4 py-2 rounded bg-surface-container text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-bright transition-colors duration-state-change"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    handleClear();
                                    setClearDialogOpen(false);
                                }}
                                className="px-4 py-2 rounded bg-error-container text-on-error-container font-label text-label-lg hover:brightness-110 transition-colors duration-state-change"
                            >
                                Clear Everything
                            </button>
                        </footer>
                    </div>
                </div>
            )}
        </div>
    );
}
