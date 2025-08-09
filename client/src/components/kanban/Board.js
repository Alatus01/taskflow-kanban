import React, { useState, useEffect, useContext } from 'react';
import { DragDropContext, Droppable } from 'react-beautiful-dnd';
import { makeStyles } from '@mui/material';
import Column from './Column';
import axios from 'axios';
import AuthContext from '../../contexts/AuthContext';
import SocketContext from '../../contexts/SocketContext';
import { reorderColumns, reorderTasks, moveTask } from '../../utils/dndUtils';
import { toast } from 'react-toastify';
import { use } from 'react';

const useStyles = makeStyles((theme) => ({
    board: {
        display: 'flex',
        flexDirection: 'row',
        height: 'calc(100vh - 64px)',
        overflowX: 'auto',
        padding: theme.spacing(2),
    },
}));

const Board = ({ boardId }) => {
    const classes = useStyles();
    const [columns, setColumns] = useState([]);
    const [loading, setLoading] = useState(true);
    const { authState } = useContext(AuthContext);
    const { socket } = useContext(SocketContext);

    useEffect(() => {
        const fetchBoardData = async () => {
            try {
                const res = await axios.get(`/api/boards/${boardId}`);
                setColumns(res.data.columns);
                setLoading(false);
            } catch (error) {
                toast.error('Failed to load board.');
                setLoading(false);
            }
        };

        fetchBoardData();

        // socket.io listeners
        if (socket) {
            socket.on('taskUpdated', (updatedTask) => {
                setColumns((prevColumns) => {
                    const newColumns = [...prevColumns];
                    const columnIndex = newColumns.findIndex(
                        (col) => col._id === updatedTask.columnIndex
                    );
                    if (columnIndex !== -1) {
                        const taskIndex = newColumns[columnIndex].tasks.findIndex(
                            (task) => task._id === updatedTask._id
                        );
                        if (taskIndex !== -1) {
                            newColumns[columnIndex].tasks[taskIndex] = updatedTask;
                        }
                    }
                    return newColumns;
                });
            });

            socket.on('taskCreated', (newTask) => {
                setColumns((prevColumns) => {
                    const newColumns = [...prevColumns];
                    const columnIndex = newColumns.findIndex(
                        (col) => col._id === newTask.columnId
                    );
                    if (columnIndex !== -1) {
                        newColumns[columnIndex].tasks.push(newTask);
                    }
                    return newColumns;
                });
            });

            socket.on('taskDeleted', (deletedTask) => {
                setColumns((prevColumns) => {
                    const newColumns = [...prevColumns];
                    newColumns.forEach((col) => {
                        col.tasks = col.tasks.filter((task) => task._id !== deletedTask._id);
                    });
                    return newColumns;
                });
            });
        }

        return () => {
            if (socket) {
                socket.off('taskUpdated');
                socket.off('taskCreated');
                socket.off('taskDeleted');
            }
        };
    }, [boardId, socket]);

    const onDragEnd = async (result) => {
        const { destination, source, draggableId, type } = result;

        if (!destination) return;

        if (destination.droppableId === source.droppableId && destination.index === source.index) return;

        if (type === 'column') {
            const newColumns = reorderColumns(
                columns,
                source.index,
                destination.index
            );
            setColumns(newColumns);

            try {
                await axios.put(`/api/boards/${boardId}/columns/reorder`, {
                    columns: newColumns.map((col) => col._id),
                });
            } catch (error) {
                toast.error('Error reordering columns.');
                setColumns(columns); // Revert to previous state on error
            }
            return;
        }

        const sourceColumn = columns.find((col) => col._id === source.droppableId);
        const destinationColumn = columns.find((col) => col._id === destination.droppableId);
        const task = sourceColumn.tasks.find((task) => task._id === draggableId);

        if (source.droppableId === destination.droppableId) {
            const newColumns = reorderTasks(
                columns,
                source.droppableId,
                source.index,
                destination.index
            );
            setColumns(newColumns);

            try {
                await axios.put(`/api/tasks/${draggableId}/move`, {
                    newColumnId: destination.droppableId,
                    newIndex: destination.index,
                });
            } catch (error) {
                toast.error('Error moving task.');
                setColumns(columns); // Revert to previous state on error
            }
        }
    };

    if (loading) {
        return <div>Loading...</div>;
    }

    return (
        <DragDropContext onDragEnd={onDragEnd}>
            <Droppable
                droppableId="all-columns"
                direction="horizontal"
                type="column"
            >
                {(provided) => (
                    <div
                        className={classes.board}
                        {...provided.droppableProps}
                        ref={provided.innerRef}
                    >
                        {columns.map((column, index) => (
                            <Column
                                key={column._id}
                                column={column}
                                index={index}
                                boardId={boardId}
                            />
                        ))}
                        {provided.placeholder}
                    </div>
                )}
            </Droppable>
        </DragDropContext>
    );
};

export default Board;