// Kanban board view displaying applications grouped into five draggable status columns.

import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { ArrowDownToLine } from 'lucide-react';
import APPLICATION_STATUSES from '../constants/applicationStatuses.js';
import BoardCard from './BoardCard.jsx';

// Groups applications into buckets keyed by status value so each board column renders its own cards.
function groupApplicationsByStatus(applications) {
  const grouped = {};

  for (const status of APPLICATION_STATUSES) {
    grouped[status.value] = [];
  }

  for (const application of applications) {
    if (grouped[application.status]) {
      grouped[application.status].push(application);
    }
  }

  return grouped;
}

// Component responsibility: renders five droppable status columns and forwards cross-column drops to the parent.
function BoardView({ applications, onStatusChange, onEdit }) {
  const groupedApplications = groupApplicationsByStatus(applications);

  // Ignores drops outside a column or in the same column, and triggers status update on cross-column moves.
  function handleDragEnd(result) {
    const { destination, source, draggableId } = result;

    if (!destination || destination.droppableId === source.droppableId) {
      return;
    }

    onStatusChange(draggableId, destination.droppableId);
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <section className="board-columns" aria-label="Applications board">
        {APPLICATION_STATUSES.map((column) => {
          const columnApplications = groupedApplications[column.value] || [];

          return (
            <div key={column.value} className={`board-column board-column-${column.value}`}>
              <header className="board-column-header">
                <div className="board-column-title">
                  <span
                    className={`board-column-dot status-dot-${column.value}`}
                    aria-hidden="true"
                  />
                  <h2>{column.label}</h2>
                </div>
                <span className="board-column-count">{columnApplications.length}</span>
              </header>

              <Droppable droppableId={column.value}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={
                      snapshot.isDraggingOver
                        ? 'board-column-body is-dragging-over'
                        : 'board-column-body'
                    }
                  >
                    {columnApplications.length === 0 && !snapshot.isDraggingOver && (
                      <div className="board-column-empty">
                        <ArrowDownToLine size={16} aria-hidden="true" />
                        <span>Drop here</span>
                      </div>
                    )}

                    {columnApplications.map((application, index) => (
                      <Draggable
                        key={application._id}
                        draggableId={application._id}
                        index={index}
                      >
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={
                              dragSnapshot.isDragging
                                ? 'board-card-wrapper is-dragging'
                                : 'board-card-wrapper'
                            }
                          >
                            <BoardCard application={application} onEdit={onEdit} />
                          </div>
                        )}
                      </Draggable>
                    ))}

                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </section>
    </DragDropContext>
  );
}

export default BoardView;
