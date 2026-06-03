class User {
  const User({
    required this.id,
    required this.fullName,
    required this.phone,
    this.email,
    this.preferredLanguage = 'en',
  });

  final String id;
  final String fullName;
  final String phone;
  final String? email;
  final String preferredLanguage;

  factory User.fromJson(Map<String, dynamic> json) => User(
        id: '${json['id'] ?? ''}',
        fullName: '${json['full_name'] ?? ''}',
        phone: '${json['phone'] ?? ''}',
        email: json['email'] as String?,
        preferredLanguage: '${json['preferred_language'] ?? 'en'}',
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'full_name': fullName,
        'phone': phone,
        'email': email,
        'preferred_language': preferredLanguage,
      };

  User copyWith({
    String? fullName,
    String? email,
    String? preferredLanguage,
  }) =>
      User(
        id: id,
        fullName: fullName ?? this.fullName,
        phone: phone,
        email: email ?? this.email,
        preferredLanguage: preferredLanguage ?? this.preferredLanguage,
      );
}
