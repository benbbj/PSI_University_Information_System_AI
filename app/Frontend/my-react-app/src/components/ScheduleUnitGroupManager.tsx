import React, { useState, useEffect } from 'react';
import styles from './ScheduleUnitGroupManager.module.css';
import LoadingModal from './LoadingModal';
import ErrorModal from './ErrorModal';
import ConfirmModal from './ConfirmModal';

interface StudentGroup {
  groupId: string;
  name: string;
  yearOfStudy: number;
  studentCount: number;
  maxCapacity: number;
  programId?: string;
  programName?: string;
}

interface ScheduleUnitGroupManagerProps {
  scheduleUnitId: string;
  onClose: () => void;
}

export const ScheduleUnitGroupManager: React.FC<ScheduleUnitGroupManagerProps> = ({
  scheduleUnitId,
  onClose,
}) => {
  const [assignedGroups, setAssignedGroups] = useState<StudentGroup[]>([]);
  const [availableGroups, setAvailableGroups] = useState<StudentGroup[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<Set<string>>(new Set());
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    message: string;
    onConfirm: () => void;
  } | null>(null);

  useEffect(() => {
    loadGroups();
  }, [scheduleUnitId]);

  const loadGroups = async () => {
    setIsLoading(true);
    setLoadingMessage('Loading groups...');
    try {
      const token = localStorage.getItem('token');
      
      // Load assigned groups
      const assignedResponse = await fetch(
        `http://localhost:8080/admin/schedule-unit-groups/schedule-unit/${scheduleUnitId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );
      
      if (!assignedResponse.ok) throw new Error('Failed to load assigned groups');
      const assignedData = await assignedResponse.json();
      setAssignedGroups(assignedData);
      
      // Load available groups
      const availableResponse = await fetch(
        `http://localhost:8080/admin/schedule-unit-groups/schedule-unit/${scheduleUnitId}/available`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );
      
      if (!availableResponse.ok) throw new Error('Failed to load available groups');
      const availableData = await availableResponse.json();
      setAvailableGroups(availableData);
      
    } catch (err: any) {
      setError(err.message || 'Failed to load groups');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectGroup = (groupId: string) => {
    setSelectedGroups(prev => {
      const newSet = new Set(prev);
      if (newSet.has(groupId)) {
        newSet.delete(groupId);
      } else {
        newSet.add(groupId);
      }
      return newSet;
    });
  };

  const handleAssignGroups = async () => {
    if (selectedGroups.size === 0) {
      setError('Please select at least one group');
      return;
    }

    setIsLoading(true);
    setLoadingMessage('Assigning groups...');
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:8080/admin/schedule-unit-groups/schedule-unit/${scheduleUnitId}/assign`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(Array.from(selectedGroups)),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to assign groups');
      }

      setSelectedGroups(new Set());
      await loadGroups();
    } catch (err: any) {
      setError(err.message || 'Failed to assign groups');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnassignGroup = (groupId: string, groupName: string) => {
    setConfirmAction({
      message: `Are you sure you want to remove group "${groupName}" from this schedule unit?`,
      onConfirm: async () => {
        setIsLoading(true);
        setLoadingMessage('Removing group...');
        try {
          const token = localStorage.getItem('token');
          const response = await fetch(
            `http://localhost:8080/admin/schedule-unit-groups/schedule-unit/${scheduleUnitId}/group/${groupId}`,
            {
              method: 'DELETE',
              headers: {
                'Authorization': `Bearer ${token}`,
              },
            }
          );

          if (!response.ok) throw new Error('Failed to remove group');

          await loadGroups();
        } catch (err: any) {
          setError(err.message || 'Failed to remove group');
        } finally {
          setIsLoading(false);
          setConfirmAction(null);
        }
      },
    });
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2>Manage Student Groups</h2>
          <button className={styles.closeButton} onClick={onClose}>×</button>
        </div>

        <div className={styles.content}>
          {/* Assigned Groups Section */}
          <div className={styles.section}>
            <h3>Assigned Groups ({assignedGroups.length})</h3>
            {assignedGroups.length === 0 ? (
              <p className={styles.emptyMessage}>No groups assigned yet</p>
            ) : (
              <div className={styles.groupList}>
                {assignedGroups.map((group) => (
                  <div key={group.groupId} className={styles.groupCard}>
                    <div className={styles.groupInfo}>
                      <div className={styles.groupName}>{group.name}</div>
                      <div className={styles.groupDetails}>
                        {group.programName} • Year {group.yearOfStudy} • {group.studentCount}/{group.maxCapacity} students
                      </div>
                    </div>
                    <button
                      className={styles.removeButton}
                      onClick={() => handleUnassignGroup(group.groupId, group.name)}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Available Groups Section */}
          <div className={styles.section}>
            <h3>Available Groups ({availableGroups.length})</h3>
            {availableGroups.length === 0 ? (
              <p className={styles.emptyMessage}>No available groups from the same program</p>
            ) : (
              <>
                <div className={styles.groupList}>
                  {availableGroups.map((group) => (
                    <div
                      key={group.groupId}
                      className={`${styles.groupCard} ${styles.selectable} ${
                        selectedGroups.has(group.groupId) ? styles.selected : ''
                      }`}
                      onClick={() => handleSelectGroup(group.groupId)}
                    >
                      <div className={styles.groupInfo}>
                        <div className={styles.groupName}>{group.name}</div>
                        <div className={styles.groupDetails}>
                          Year {group.yearOfStudy} • {group.studentCount}/{group.maxCapacity} students
                        </div>
                      </div>
                      <div className={styles.checkbox}>
                        {selectedGroups.has(group.groupId) && '✓'}
                      </div>
                    </div>
                  ))}
                </div>
                {selectedGroups.size > 0 && (
                  <button className={styles.assignButton} onClick={handleAssignGroups}>
                    Assign {selectedGroups.size} Group{selectedGroups.size > 1 ? 's' : ''}
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        <div className={styles.footer}>
          <button className={styles.doneButton} onClick={onClose}>
            Done
          </button>
        </div>
      </div>

      {isLoading && <LoadingModal isOpen={true} message={loadingMessage} />}
      {error && (
        <ErrorModal 
          isOpen={true} 
          title="Error" 
          message={error} 
          type="error"
          onClose={() => setError(null)} 
        />
      )}
      {confirmAction && (
        <ConfirmModal
          isOpen={true}
          title="Confirm Action"
          message={confirmAction.message}
          onConfirm={confirmAction.onConfirm}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
};
