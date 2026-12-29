package com.orcatech.platform.config;

import com.orcatech.platform.security.CustomUserDetailsService;
import com.orcatech.platform.security.JwtTokenProvider;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.MessengerService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@EnableWebSocketMessageBroker
public class WebSocketStompConfig implements WebSocketMessageBrokerConfigurer {
    private static final Pattern TOPIC = Pattern.compile("/topic/rooms/([a-f0-9-]{36})(?:/pin|/polls)?");
    private final JwtTokenProvider jwt;
    private final CustomUserDetailsService users;
    private final MessengerService rooms;
    @Value("${orca.cors.allowed-origins}")
    private String origins;

    public WebSocketStompConfig(JwtTokenProvider jwt, CustomUserDetailsService users, MessengerService rooms) {
        this.jwt = jwt;
        this.users = users;
        this.rooms = rooms;
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registry) {
        registry.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                var h = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (h == null || h.getCommand() == null) return message;
                var cmd = h.getCommand();
                if (cmd == StompCommand.CONNECT || cmd == StompCommand.STOMP) {
                    String bearer = h.getFirstNativeHeader("Authorization");
                    h.removeNativeHeader("Authorization");
                    if (bearer == null || !bearer.startsWith("Bearer ")) throw denied();
                    var actor = users.loadById(jwt.validateAndExtractUserId(bearer.substring(7)));
                    if (!actor.isEnabled()) throw denied();
                    h.setUser(new UsernamePasswordAuthenticationToken(actor, null, actor.getAuthorities()));
                } else if (cmd == StompCommand.SUBSCRIBE || cmd == StompCommand.SEND) {
                    if (!(h.getUser() instanceof UsernamePasswordAuthenticationToken auth)
                            || !(auth.getPrincipal() instanceof OrcaUserPrincipal actor)
                            || h.getDestination() == null) throw denied();
                    if (cmd == StompCommand.SUBSCRIBE) {
                        var match = TOPIC.matcher(h.getDestination());
                        if (!match.matches()) throw denied();
                        rooms.requireRoomAccess(actor, UUID.fromString(match.group(1)));
                    } else if (!"/app/chat.send".equals(h.getDestination())) {
                        throw denied();
                    }
                } else if (cmd != StompCommand.UNSUBSCRIBE && cmd != StompCommand.DISCONNECT) {
                    throw denied();
                }
                return message;
            }
            private AccessDeniedException denied() {
                return new AccessDeniedException("STOMP access denied");
            }
        });
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic", "/queue");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws-orca").setAllowedOrigins(origins.split(","));
    }
}
