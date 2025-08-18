/**
 * Reorders a list when items are dragged within the same column
 * @param {Array} list - The list to reorder
 * @param {number} startIndex - The index of the dragged item
 * @param {number} endIndex - The index where the item is dropped
 * @returns {Array} - The reordered list
 */
export const reorder = (list, startIndex, endIndex) => {
  const result = Array.from(list);
  const [removed] = result.splice(startIndex, 1);
  result.splice(endIndex, 0, removed);

  // Update the order property of each item
  return result.map((item, index) => ({
    ...item,
    order: index
  }));
};

/**
 * Moves an item from one list to another
 * @param {Object} source - The source column data
 * @param {Object} destination - The destination column data
 * @param {Object} droppableSource - Source droppable info
 * @param {Object} droppableDestination - Destination droppable info
 * @returns {Object} - The updated source and destination columns
 */
export const move = (source, destination, droppableSource, droppableDestination) => {
  const sourceClone = Array.from(source.items);
  const destClone = Array.from(destination.items || []);
  const [removed] = sourceClone.splice(droppableSource.index, 1);

  // Update the item's column reference
  const updatedItem = {
    ...removed,
    column: droppableDestination.droppableId
  };

  destClone.splice(droppableDestination.index, 0, updatedItem);

  // Update order properties for both lists
  const updatedSource = {
    ...source,
    items: sourceClone.map((item, index) => ({
      ...item,
      order: index
    }))
  };

  const updatedDestination = {
    ...destination,
    items: destClone.map((item, index) => ({
      ...item,
      order: index
    }))
  };

  return {
    updatedSource,
    updatedDestination,
    movedItem: updatedItem
  };
};

/**
 * Handles the complete drag-and-drop logic
 * @param {Object} result - The drag result from react-beautiful-dnd
 * @param {Array} columns - Current columns state
 * @param {Function} setColumns - State setter for columns
 * @param {Function} onTaskMove - Callback when a task is moved between columns
 */
export const handleDragEnd = async (result, columns, setColumns, onTaskMove) => {
  const { source, destination, type } = result;

  // Dropped outside the list
  if (!destination) {
    return;
  }

  // No movement
  if (
    destination.droppableId === source.droppableId &&
    destination.index === source.index
  ) {
    return;
  }

  // Column reordering
  if (type === 'COLUMN') {
    const newColumns = reorder(
      columns,
      source.index,
      destination.index
    );
    setColumns(newColumns);
    return;
  }

  // Task reordering within the same column
  if (source.droppableId === destination.droppableId) {
    const column = columns.find(col => col._id === source.droppableId);
    const newTasks = reorder(
      column.tasks,
      source.index,
      destination.index
    );

    setColumns(columns.map(col => 
      col._id === source.droppableId 
        ? { ...col, tasks: newTasks } 
        : col
    ));
  } 
  // Task moving between columns
  else {
    const sourceColumn = columns.find(col => col._id === source.droppableId);
    const destColumn = columns.find(col => col._id === destination.droppableId);

    const result = move(
      { id: source.droppableId, items: sourceColumn.tasks },
      { id: destination.droppableId, items: destColumn.tasks },
      source,
      destination
    );

    setColumns(columns.map(column => {
      if (column._id === source.droppableId) {
        return { ...column, tasks: result.updatedSource.items };
      }
      if (column._id === destination.droppableId) {
        return { ...column, tasks: result.updatedDestination.items };
      }
      return column;
    }));

    // Call the move callback if provided
    if (onTaskMove) {
      await onTaskMove(
        result.movedItem._id,
        destination.droppableId,
        destination.index
      );
    }
  }
};

/**
 * Gets the list style for droppable components
 * @param {boolean} isDraggingOver - Whether the list is being dragged over
 * @returns {Object} - Style object
 */
export const getListStyle = (isDraggingOver) => ({
  background: isDraggingOver ? 'rgba(0, 0, 0, 0.1)' : 'transparent',
  padding: 8,
  minHeight: 100,
  transition: 'background-color 0.2s ease',
  borderRadius: 4
});

/**
 * Gets the item style for draggable components
 * @param {boolean} isDragging - Whether the item is being dragged
 * @param {Object} draggableStyle - Default draggable style
 * @returns {Object} - Style object
 */
export const getItemStyle = (isDragging, draggableStyle) => ({
  userSelect: 'none',
  margin: '0 0 8px 0',
  background: isDragging ? 'rgba(255, 255, 255, 0.9)' : '#fff',
  boxShadow: isDragging ? '0 4px 12px rgba(0, 0, 0, 0.2)' : '0 1px 3px rgba(0, 0, 0, 0.1)',
  borderRadius: 4,
  ...draggableStyle
});

/**
 * Gets the column header style for draggable columns
 * @param {boolean} isDragging - Whether the column is being dragged
 * @returns {Object} - Style object
 */
export const getColumnHeaderStyle = (isDragging) => ({
  cursor: 'move',
  opacity: isDragging ? 0.8 : 1,
  transition: 'opacity 0.2s ease'
});

/**
 * Generates a unique droppable ID for columns
 * @param {string} columnId - The column ID
 * @returns {string} - The droppable ID
 */
export const getDroppableId = (columnId) => `droppable-${columnId}`;

/**
 * Generates a unique draggable ID for tasks
 * @param {string} taskId - The task ID
 * @returns {string} - The draggable ID
 */
export const getDraggableId = (taskId) => `draggable-${taskId}`;