import 'package:flutter/material.dart';
import 'package:data_table_2/data_table_2.dart';
import 'package:fl_chart/fl_chart.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  int _selectedIndex = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Row(
        children: [
          NavigationRail(
            selectedIndex: _selectedIndex,
            onDestinationSelected: (int index) {
              setState(() {
                _selectedIndex = index;
              });
            },
            labelType: NavigationRailLabelType.all,
            leading: const Padding(
              padding: EdgeInsets.symmetric(vertical: 24.0),
              child: Icon(Icons.security, size: 40, color: Colors.indigo),
            ),
            destinations: const [
              NavigationRailDestination(
                icon: Icon(Icons.dashboard),
                label: Text('Overview'),
              ),
              NavigationRailDestination(
                icon: Icon(Icons.medication),
                label: Text('Drugs'),
              ),
              NavigationRailDestination(
                icon: Icon(Icons.report),
                label: Text('Reports'),
              ),
              NavigationRailDestination(
                icon: Icon(Icons.settings),
                label: Text('Settings'),
              ),
            ],
          ),
          const VerticalDivider(thickness: 1, width: 1),
          Expanded(
            child: _selectedIndex == 0 ? const _OverviewPage() : const Center(child: Text("Page under construction")),
          ),
        ],
      ),
    );
  }
}

class _OverviewPage extends StatelessWidget {
  const _OverviewPage();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Pharmacovigilance Overview',
            style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold, color: Colors.black87),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              _StatCard(title: 'Total ADR Reports', value: '1,248', icon: Icons.description, color: Colors.blue),
              const SizedBox(width: 16),
              _StatCard(title: 'Severe Cases', value: '42', icon: Icons.warning, color: Colors.red),
              const SizedBox(width: 16),
              _StatCard(title: 'Active Drugs Monitored', value: '156', icon: Icons.medication, color: Colors.green),
            ],
          ),
          const SizedBox(height: 32),
          const Text(
            'Recent Drug Safety Reports',
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 16),
          // Filter Bar
           Row(
             children: [
               Expanded(
                 child: TextField(
                   decoration: InputDecoration(
                     hintText: 'Search Drug Name...',
                     prefixIcon: const Icon(Icons.search),
                     border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                     contentPadding: const EdgeInsets.symmetric(vertical: 0, horizontal: 16)
                   ),
                 ),
               ),
               const SizedBox(width: 16),
               DropdownButton<String>(
                 hint: const Text('Severity'),
                 items: const [
                    DropdownMenuItem(value: 'All', child: Text('All Severity')),
                    DropdownMenuItem(value: 'High', child: Text('High')),
                    DropdownMenuItem(value: 'Medium', child: Text('Medium')),
                    DropdownMenuItem(value: 'Low', child: Text('Low')),
                 ], 
                 onChanged: (val){}
               ),
             ],
           ),
           const SizedBox(height: 16),
          Expanded(
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.05), blurRadius: 10)]
              ),
              child: DataTable2(
                columnSpacing: 12,
                horizontalMargin: 12,
                minWidth: 600,
                columns: const [
                  DataColumn2(label: Text('Drug Name'), size: ColumnSize.L),
                  DataColumn(label: Text('Patient ID')),
                  DataColumn(label: Text('Date')),
                  DataColumn(label: Text('Reaction Type')),
                  DataColumn(label: Text('Severity')),
                  DataColumn(label: Text('Status')),
                ],
                rows: [
                  _buildRow('Amoxicillin', 'P-10234', '2025-01-15', 'Skin Rash', 'Low', 'Resolved'),
                  _buildRow('Ciprofloxacin', 'P-10455', '2025-01-14', 'Anaphylaxis', 'High', 'Review Needed'),
                  _buildRow('Ibuprofen', 'P-11002', '2025-01-14', 'Nausea', 'Low', 'Resolved'),
                  _buildRow('Metformin', 'P-09221', '2025-01-13', 'Dizziness', 'Medium', 'Monitoring'),
                  _buildRow('Atorvastatin', 'P-08812', '2025-01-12', 'Muscle Pain', 'Medium', 'Monitoring'),
                  _buildRow('Lisinopril', 'P-12300', '2025-01-10', 'Cough', 'Low', 'Resolved'),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  DataRow _buildRow(String drug, String pid, String date, String reaction, String severity, String status) {
    return DataRow(cells: [
      DataCell(Text(drug, style: const TextStyle(fontWeight: FontWeight.bold))),
      DataCell(Text(pid)),
      DataCell(Text(date)),
      DataCell(Text(reaction)),
      DataCell(Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: severity == 'High' ? Colors.red.shade100 : (severity == 'Medium' ? Colors.orange.shade100 : Colors.green.shade100),
          borderRadius: BorderRadius.circular(12)
        ),
        child: Text(severity, style: TextStyle(
          color: severity == 'High' ? Colors.red.shade800 : (severity == 'Medium' ? Colors.orange.shade800 : Colors.green.shade800),
          fontWeight: FontWeight.bold
        ))
      )),
      DataCell(Text(status)),
    ]);
  }
}

class _StatCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  final MaterialColor color;

  const _StatCard({required this.title, required this.value, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.grey.shade200),
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(color: color.shade50, borderRadius: BorderRadius.circular(8)),
              child: Icon(icon, color: color, size: 30),
            ),
            const SizedBox(width: 16),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: TextStyle(color: Colors.grey.shade600, fontSize: 14)),
                Text(value, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold)),
              ],
            )
          ],
        ),
      ),
    );
  }
}
