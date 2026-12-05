export function parseIncidentType(type: string, desc?: string): { displayType: string; cleanDescription: string } {
    if (type === 'OTHER' && desc) {
        const match = desc.match(/^\[([A-Z_]+)\]\s*(.*)$/s);
        if (match && ['SENSOR_ERROR', 'INTRUSION', 'SYSTEM_ERROR', 'WRONG_LOCKER', 'LOST_ITEMS'].includes(match[1])) {
            return { displayType: match[1], cleanDescription: match[2] || desc };
        }
    }
    return { displayType: type || 'OTHER', cleanDescription: desc || '' };
}
