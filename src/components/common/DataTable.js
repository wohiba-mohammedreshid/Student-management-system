import React from 'react';

function DataTable({ columns, rows, rowKey, className = '', wrapperClassName = '', emptyMessage = 'No records to display.' }) {
  return <div className={`shared-table-wrap ${wrapperClassName}`}><table className={`shared-table ${className}`}><thead><tr>{columns.map((column) => <th key={column.key} scope="col" className={column.headerClassName}>{column.label}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={rowKey ? rowKey(row) : row.id || index}>{columns.map((column, columnIndex) => { const content = column.render ? column.render(row) : row[column.key]; return columnIndex === 0 ? <th key={column.key} scope="row" className={column.cellClassName}>{content}</th> : <td key={column.key} className={column.cellClassName}>{content}</td>; })}</tr>) : <tr><td colSpan={columns.length} className="shared-table-empty">{emptyMessage}</td></tr>}</tbody></table></div>;
}

export default DataTable;
